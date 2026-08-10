-- CreateTable
CREATE TABLE "WebsiteSettings" (
  "id" TEXT NOT NULL,
  "schoolId" TEXT NOT NULL,
  "templateId" TEXT NOT NULL DEFAULT 'modern',
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "headline" TEXT NOT NULL DEFAULT '',
  "intro" TEXT NOT NULL DEFAULT '',
  "primaryAction" TEXT NOT NULL DEFAULT 'Apply for admission',
  "announcement" TEXT NOT NULL DEFAULT '',
  "facebook" TEXT NOT NULL DEFAULT '',
  "instagram" TEXT NOT NULL DEFAULT '',
  "x" TEXT NOT NULL DEFAULT '',
  "metaTitle" TEXT NOT NULL DEFAULT '',
  "metaDescription" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "WebsiteSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebsitePage" (
  "id" TEXT NOT NULL,
  "schoolId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "summary" TEXT NOT NULL DEFAULT '',
  "blocks" JSONB NOT NULL DEFAULT '[]',
  "status" TEXT NOT NULL DEFAULT 'draft',
  "publishedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "WebsitePage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebsitePost" (
  "id" TEXT NOT NULL,
  "schoolId" TEXT NOT NULL,
  "authorId" TEXT,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'News',
  "excerpt" TEXT NOT NULL DEFAULT '',
  "content" JSONB NOT NULL DEFAULT '{}',
  "contentHtml" TEXT NOT NULL DEFAULT '',
  "featuredImageUrl" TEXT,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "publishedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "WebsitePost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebsiteMedia" (
  "id" TEXT NOT NULL,
  "schoolId" TEXT NOT NULL,
  "uploadedById" TEXT,
  "name" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'image',
  "purpose" TEXT NOT NULL DEFAULT 'general',
  "path" TEXT NOT NULL,
  "publicUrl" TEXT NOT NULL,
  "altText" TEXT NOT NULL DEFAULT '',
  "fileSize" INTEGER NOT NULL DEFAULT 0,
  "contentType" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "WebsiteMedia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WebsiteSettings_schoolId_key" ON "WebsiteSettings"("schoolId");
CREATE INDEX "WebsiteSettings_schoolId_isPublished_idx" ON "WebsiteSettings"("schoolId", "isPublished");
CREATE UNIQUE INDEX "WebsitePage_schoolId_slug_key" ON "WebsitePage"("schoolId", "slug");
CREATE INDEX "WebsitePage_schoolId_status_updatedAt_idx" ON "WebsitePage"("schoolId", "status", "updatedAt" DESC);
CREATE UNIQUE INDEX "WebsitePost_schoolId_slug_key" ON "WebsitePost"("schoolId", "slug");
CREATE INDEX "WebsitePost_schoolId_status_publishedAt_idx" ON "WebsitePost"("schoolId", "status", "publishedAt" DESC);
CREATE INDEX "WebsitePost_authorId_idx" ON "WebsitePost"("authorId");
CREATE INDEX "WebsiteMedia_schoolId_createdAt_idx" ON "WebsiteMedia"("schoolId", "createdAt" DESC);
CREATE INDEX "WebsiteMedia_uploadedById_idx" ON "WebsiteMedia"("uploadedById");

-- AddForeignKey
ALTER TABLE "WebsiteSettings" ADD CONSTRAINT "WebsiteSettings_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WebsitePage" ADD CONSTRAINT "WebsitePage_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WebsitePost" ADD CONSTRAINT "WebsitePost_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WebsitePost" ADD CONSTRAINT "WebsitePost_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "WebsiteMedia" ADD CONSTRAINT "WebsiteMedia_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WebsiteMedia" ADD CONSTRAINT "WebsiteMedia_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
