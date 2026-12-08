const { createClient } = require('@supabase/supabase-js');

const bucketCache = new Set();

const slugify = (value = '') =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');

const getBucketName = (key, fallback) => process.env[key] || fallback;

const buckets = {
  schoolAssets: getBucketName('SUPABASE_STORAGE_SCHOOL_BUCKET', 'school-assets'),
  studentPhotos: getBucketName('SUPABASE_STORAGE_STUDENT_BUCKET', 'student-photos'),
  staffDocuments: getBucketName('SUPABASE_STORAGE_DOCUMENT_BUCKET', 'staff-documents'),
  websiteMedia: getBucketName('SUPABASE_STORAGE_WEBSITE_BUCKET', 'website-media'),
};

let supabase = null;

const getSupabaseClient = () => {
  if (supabase) {
    return supabase;
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl) {
    throw new Error('SUPABASE_URL is not set');
  }

  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set');
  }

  supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return supabase;
};

const ensureBucket = async (bucketName, isPublic = true) => {
  if (bucketCache.has(bucketName)) return;

  const client = getSupabaseClient();
  const { data: existingBuckets, error: listError } = await client.storage.listBuckets();
  if (listError) throw listError;

  const exists = existingBuckets.some((bucket) => bucket.name === bucketName);
  if (!exists) {
    const { error: createError } = await client.storage.createBucket(bucketName, {
      public: isPublic,
      fileSizeLimit: 10 * 1024 * 1024,
    });
    if (createError && !String(createError.message || '').toLowerCase().includes('already exists')) {
      throw createError;
    }
  }

  bucketCache.add(bucketName);
};

const uploadBuffer = async ({ bucket, objectPath, buffer, contentType, cacheControl = '3600', upsert = true }) => {
  await ensureBucket(bucket, true);
  const client = getSupabaseClient();

  const { error } = await client.storage.from(bucket).upload(objectPath, buffer, {
    contentType,
    cacheControl,
    upsert,
  });

  if (error) throw error;

  const { data } = client.storage.from(bucket).getPublicUrl(objectPath);
  return {
    path: objectPath,
    publicUrl: data.publicUrl,
  };
};

const deleteObject = async ({ bucket, objectPath }) => {
  if (!bucket || !objectPath) return;
  const client = getSupabaseClient();
  const { error } = await client.storage.from(bucket).remove([objectPath]);
  if (error) throw error;
};

module.exports = {
  buckets,
  deleteObject,
  getSupabaseClient,
  slugify,
  uploadBuffer,
};
