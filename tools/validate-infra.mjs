// Pin the parts of infra/*.json that the site's privacy, security and
// delivery depend on, so a template edit that weakens one fails CI before any
// change set is made. cfn-lint checks the schema; this checks the intent.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const DOMAIN = 'links.thingelstad.xyz';
// GitHub's immutable subject (owner and repository ids), so a renamed or
// recreated repository with the same name cannot assume the role.
const SUBJECT = 'repo:jthingelstad@5351/links.thingelstad.xyz@1431527619';
export const NAMES = [
  'storage',
  'site',
  'delivery',
  'certificate',
  'deployment',
  'publisher',
];

export async function readInfra(folder = 'infra') {
  const templates = {};
  for (const name of NAMES)
    templates[name] = JSON.parse(
      await fs.readFile(`${folder}/${name}.json`, 'utf8'),
    );
  return templates;
}

export function validate({
  storage,
  site,
  delivery,
  certificate,
  deployment,
  publisher,
}) {
  // One private, retained, versioned, encrypted web bucket.
  assert.deepEqual(
    Object.entries(storage.Resources)
      .filter(([, r]) => r.Type === 'AWS::S3::Bucket')
      .map(([name]) => name),
    ['SiteBucket', 'BookmarkInbox'],
    'storage has the public origin and the separate private bookmark inbox',
  );
  const bucket = storage.Resources.SiteBucket;
  const inbox = storage.Resources.BookmarkInbox;
  assert.equal(inbox.DeletionPolicy, 'Retain');
  assert.equal(inbox.UpdateReplacePolicy, 'Retain');
  assert.equal(
    inbox.Properties.BucketName['Fn::Sub'],
    '${AWS::StackName}-inbox-${AWS::AccountId}',
  );
  for (const property of [
    'PublicAccessBlockConfiguration',
    'BucketEncryption',
    'OwnershipControls',
    'VersioningConfiguration',
  ])
    assert.deepEqual(inbox.Properties[property], bucket.Properties[property]);
  const inboxPolicy =
    storage.Resources.BookmarkInboxPolicy.Properties.PolicyDocument.Statement;
  assert.equal(
    inboxPolicy.length,
    1,
    'the inbox has no CloudFront or public grant',
  );
  assert.equal(inboxPolicy[0].Effect, 'Deny');
  assert.deepEqual(inboxPolicy[0].Condition, {
    Bool: { 'aws:SecureTransport': 'false' },
  });
  const p = bucket.Properties;
  assert.equal(bucket.DeletionPolicy, 'Retain');
  assert.equal(bucket.UpdateReplacePolicy, 'Retain');
  assert.deepEqual(p.PublicAccessBlockConfiguration, {
    BlockPublicAcls: true,
    IgnorePublicAcls: true,
    BlockPublicPolicy: true,
    RestrictPublicBuckets: true,
  });
  assert.equal(
    p.OwnershipControls.Rules[0].ObjectOwnership,
    'BucketOwnerEnforced',
  );
  assert.equal(p.VersioningConfiguration.Status, 'Enabled');
  // SSE-S3 keeps a single-part upload's ETag equal to its md5, which the
  // deploy's diff relies on (tools/delivery-plan.mjs). SSE-KMS would not.
  assert.equal(
    p.BucketEncryption.ServerSideEncryptionConfiguration[0]
      .ServerSideEncryptionByDefault.SSEAlgorithm,
    'AES256',
  );
  const rules = p.LifecycleConfiguration.Rules;
  assert.ok(
    rules.some(
      (rule) =>
        rule.Status === 'Enabled' &&
        rule.NoncurrentVersionExpiration?.NoncurrentDays === 30,
    ),
    'removed and replaced objects are kept 30 days',
  );
  assert.ok(
    rules.some(
      (rule) =>
        rule.Status === 'Enabled' &&
        rule.AbortIncompleteMultipartUpload?.DaysAfterInitiation === 7,
    ),
  );
  const statements =
    storage.Resources.SiteBucketPolicy.Properties.PolicyDocument.Statement;
  assert.ok(
    statements.some(
      (s) =>
        s.Effect === 'Deny' &&
        s.Condition?.Bool?.['aws:SecureTransport'] === 'false',
    ),
  );
  const grant = statements.find((s) => s['Fn::If'])['Fn::If'][1];
  assert.equal(grant.Principal.Service, 'cloudfront.amazonaws.com');
  assert.equal(grant.Action, 's3:GetObject');
  assert.match(
    grant.Condition.StringEquals['AWS:SourceArn']['Fn::Sub'],
    /:distribution\/\$\{DistributionId\}$/,
    'only this distribution reads the bucket',
  );

  assert.equal(certificate.Resources.Certificate.Properties.DomainName, DOMAIN);
  assert.equal(
    certificate.Resources.Certificate.Properties.ValidationMethod,
    'DNS',
  );

  // HTTPS through a signed origin; nothing reaches the bucket directly.
  assert.ok(
    !JSON.stringify(site).includes('s3-website'),
    'Use signed HTTPS origins',
  );
  const oac = site.Resources.OriginAccess.Properties.OriginAccessControlConfig;
  assert.equal(oac.SigningBehavior, 'always');
  assert.equal(oac.OriginAccessControlOriginType, 's3');
  const dist = site.Resources.Distribution.Properties.DistributionConfig;
  const behavior = dist.DefaultCacheBehavior;
  assert.equal(behavior.ViewerProtocolPolicy, 'redirect-to-https');
  assert.deepEqual(behavior.AllowedMethods, ['GET', 'HEAD']);
  assert.equal(behavior.Compress, true);
  assert.deepEqual(dist.Aliases['Fn::If'][1], [DOMAIN]);
  assert.equal(
    dist.ViewerCertificate['Fn::If'][1].MinimumProtocolVersion,
    'TLSv1.2_2021',
  );
  assert.equal(dist.DefaultRootObject, 'index.html');
  assert.deepEqual(
    behavior.FunctionAssociations.map((f) => [
      f.EventType,
      f.FunctionARN['Fn::GetAtt'][0],
    ]),
    [
      ['viewer-request', 'IndexFunction'],
      ['viewer-response', 'CrawlerFunction'],
    ],
  );
  for (const name of ['IndexFunction', 'CrawlerFunction'])
    assert.equal(
      site.Resources[name].Properties.FunctionConfig.Runtime,
      'cloudfront-js-2.0',
    );
  for (const code of [403, 404]) {
    const page = dist.CustomErrorResponses.find((e) => e.ErrorCode === code);
    assert.equal(page.ResponseCode, 404);
    assert.equal(page.ResponsePagePath, '/404.html');
  }
  // The cache key is the path alone: no query string, cookie or header reaches
  // the origin, so a ?ts= or a tracking parameter never splits the cache.
  const cache = site.Resources.CachePolicy.Properties.CachePolicyConfig;
  const key = cache.ParametersInCacheKeyAndForwardedToOrigin;
  assert.equal(cache.MinTTL, 0);
  assert.equal(key.EnableAcceptEncodingGzip, true);
  assert.equal(key.EnableAcceptEncodingBrotli, true);
  assert.equal(key.QueryStringsConfig.QueryStringBehavior, 'none');
  assert.equal(key.CookiesConfig.CookieBehavior, 'none');
  assert.equal(key.HeadersConfig.HeaderBehavior, 'none');
  assert.ok(!behavior.OriginRequestPolicyId, 'nothing extra is forwarded');
  const security =
    site.Resources.Headers.Properties.ResponseHeadersPolicyConfig
      .SecurityHeadersConfig;
  assert.equal(security.ContentTypeOptions.Override, true);
  assert.equal(
    security.StrictTransportSecurity.AccessControlMaxAgeSec,
    31536000,
  );

  // The access log keeps no client address and no cookie, for 24 months (731 days).
  const accessLog = site.Resources.AccessLogDelivery.Properties.RecordFields;
  assert.ok(accessLog.includes('time-to-first-byte'));
  assert.ok(
    !accessLog.some((field) =>
      /^c-ip|^c-port|x-forwarded-for|cs\(Cookie\)|cs\(Referer\)/i.test(field),
    ),
    'The access log records no client addresses, cookies or referrers',
  );
  assert.equal(site.Resources.AccessLogGroup.Properties.RetentionInDays, 731);
  // No CloudWatch alarm since November 3, 2026 (Jamie kept a handful
  // account-wide, none here).
  assert.deepEqual(
    Object.values(site.Resources).filter(
      (r) => r.Type === 'AWS::CloudWatch::Alarm',
    ),
    [],
  );

  // One role, assumable only from this repository's main branch, that can
  // publish objects and invalidate this distribution and nothing else.
  assert.deepEqual(Object.keys(delivery.Resources), ['DeploymentRole']);
  const role = delivery.Resources.DeploymentRole.Properties;
  const trust = role.AssumeRolePolicyDocument.Statement;
  assert.equal(trust.length, 1);
  assert.equal(trust[0].Action, 'sts:AssumeRoleWithWebIdentity');
  assert.match(
    trust[0].Principal.Federated['Fn::Sub'],
    /:oidc-provider\/token\.actions\.githubusercontent\.com$/,
  );
  const claim = trust[0].Condition.StringEquals;
  assert.deepEqual(Object.keys(trust[0].Condition), ['StringEquals']);
  assert.equal(
    claim['token.actions.githubusercontent.com:aud'],
    'sts.amazonaws.com',
  );
  assert.equal(
    claim['token.actions.githubusercontent.com:sub'],
    `${SUBJECT}:ref:refs/heads/main`,
  );
  // GitHub can promote one package and start/watch one publisher. It cannot
  // write the website or read captures.
  assert.equal(role.Policies.length, 1);
  assert.equal(role.Policies[0].PolicyName, 'PromotePublisher');
  assert.deepEqual(role.Policies[0].PolicyDocument.Statement, [
    {
      Effect: 'Allow',
      Action: ['s3:PutObject'],
      Resource: {
        'Fn::Sub':
          'arn:${AWS::Partition}:s3:::${PublisherBucket}/releases/current.zip',
      },
    },
    {
      Effect: 'Allow',
      Action: ['codebuild:StartBuild', 'codebuild:BatchGetBuilds'],
      Resource: {
        'Fn::Sub':
          'arn:${AWS::Partition}:codebuild:${AWS::Region}:${AWS::AccountId}:project/${PublisherProject}',
      },
    },
  ]);
  assert.ok(!role.ManagedPolicyArns);
  const project = publisher.Resources.Project.Properties;
  assert.equal(project.ConcurrentBuildLimit, 1);
  assert.deepEqual(project.Source, {
    Type: 'S3',
    Location: { 'Fn::Sub': '${InboxBucket}/releases/current.zip' },
    BuildSpec: 'tools/publisher-buildspec.yml',
  });
  assert.equal(project.Environment.PrivilegedMode, false);
  const start =
    publisher.Resources.StartRole.Properties.Policies[0].PolicyDocument
      .Statement;
  assert.deepEqual(start, [
    {
      Effect: 'Allow',
      Action: ['codebuild:StartBuild'],
      Resource: { 'Fn::GetAtt': ['Project', 'Arn'] },
    },
  ]);
  const rule = publisher.Resources.BookmarkRule.Properties;
  assert.deepEqual(rule.EventPattern, {
    source: ['pinboard'],
    'detail-type': ['bookmarks-ready'],
  });
  assert.equal(rule.EventBusName.Ref, 'PublishingBus');
  assert.ok(!JSON.stringify(publisher).includes('DeleteObjectVersion'));
  const publisherRole = publisher.Resources.PublisherRole.Properties;
  assert.equal(
    publisherRole.AssumeRolePolicyDocument.Statement[0].Principal.Service,
    'codebuild.amazonaws.com',
  );
  assert.equal(publisherRole.Policies[0].PolicyName, 'SiteDelivery');
  assert.deepEqual(publisherRole.Policies[0].PolicyDocument.Statement, [
    {
      Effect: 'Allow',
      Action: ['s3:ListBucket', 's3:GetBucketLocation'],
      Resource: { 'Fn::Sub': 'arn:${AWS::Partition}:s3:::${SiteBucket}' },
    },
    {
      Effect: 'Allow',
      Action: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
      Resource: { 'Fn::Sub': 'arn:${AWS::Partition}:s3:::${SiteBucket}/*' },
    },
    {
      Effect: 'Allow',
      Action: ['cloudfront:CreateInvalidation', 'cloudfront:GetInvalidation'],
      Resource: {
        'Fn::Sub':
          'arn:${AWS::Partition}:cloudfront::${AWS::AccountId}:distribution/${DistributionId}',
      },
    },
  ]);
  assert.equal(deployment.account, '999153317627');
  assert.equal(deployment.region, 'us-east-1');
  assert.equal(deployment.productionUrl, `https://${DOMAIN}/`);
  assert.equal(
    deployment.siteBucket,
    `${deployment.stacks.storage}-web-${deployment.account}`,
  );
  assert.equal(
    site.Parameters.SiteBucket.Default,
    deployment.siteBucket,
    'site.json names the bucket storage.json makes',
  );
  assert.equal(
    deployment.stackTags.Repository,
    'jthingelstad/links.thingelstad.xyz',
  );
  // The Linking Things MCP was retired on 2026-12-05 (the thingelstad.com
  // MCP holds every link): nothing routes /mcp away from the site bucket,
  // and the publisher holds no Lambda or links-mcp grant.
  assert.ok(
    !site.Resources.Distribution.Properties.DistributionConfig.CacheBehaviors,
    'the distribution has one behaviour, the site bucket',
  );
  assert.ok(
    !/mcp|lambda/i.test(JSON.stringify(publisher)),
    'the publisher has no MCP or Lambda grant',
  );
  assert.ok(!deployment.stacks.mcp, 'there is no links-mcp stack');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // No em dash anywhere in the infrastructure (AWS names and descriptions use
  // hyphens).
  const dash = String.fromCodePoint(0x2014);
  for (const file of await fs.readdir('infra'))
    assert.ok(
      !(await fs.readFile(`infra/${file}`, 'utf8')).includes(dash),
      `infra/${file} has an em dash`,
    );
  validate(await readInfra());
  console.log(
    'One private retained versioned bucket, HTTPS through OAC, a path-only cache key, a log without client addresses, and a main-only OIDC role validated.',
  );
}
