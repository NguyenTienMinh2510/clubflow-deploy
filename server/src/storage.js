// CV files in an S3-compatible bucket (Neon Object Storage). Without one, the bytes stay in the cv_files table.
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { config } from './config.js';

const { storage } = config;
const s3 =
  storage &&
  new S3Client({
    endpoint: storage.endpoint,
    region: storage.region,
    credentials: { accessKeyId: storage.accessKeyId, secretAccessKey: storage.secretAccessKey },
    forcePathStyle: true, // Neon only answers path-style addresses
  });
const object = (name) => ({ Bucket: storage.bucket, Key: `cv/${name}` });

export async function saveCv(db, name, data) {
  if (s3) await s3.send(new PutObjectCommand({ ...object(name), Body: data, ContentType: 'application/pdf' }));
  else await db.query('INSERT INTO cv_files (name, data) VALUES ($1, $2)', [name, data]);
}

// The seeded sample CV is always in the table, so look there first.
export async function readCv(db, name) {
  const row = (await db.query('SELECT data FROM cv_files WHERE name = $1', [name])).rows[0];
  if (row || !s3) return row?.data;
  try {
    return Buffer.from(await (await s3.send(new GetObjectCommand(object(name)))).Body.transformToByteArray());
  } catch (err) {
    if (err.name === 'NoSuchKey') return undefined;
    throw err;
  }
}
