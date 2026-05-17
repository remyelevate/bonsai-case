-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "vector";

-- CreateEnum
CREATE TYPE "analysis_status" AS ENUM ('pending', 'parsing', 'indexing', 'checking', 'completed', 'failed');

-- CreateEnum
CREATE TYPE "uploaded_file_type" AS ENUM ('annual_account_pdf', 'sra_checklist_excel');

-- CreateEnum
CREATE TYPE "check_result_status" AS ENUM ('satisfied', 'not_satisfied', 'undetermined');

-- CreateEnum
CREATE TYPE "ai_provider" AS ENUM ('openai', 'anthropic', 'azure');

-- CreateEnum
CREATE TYPE "ai_run_status" AS ENUM ('queued', 'running', 'succeeded', 'failed');

-- CreateTable
CREATE TABLE "user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "user_id" TEXT NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account" (
    "id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "id_token" TEXT,
    "access_token_expires_at" TIMESTAMP(3),
    "refresh_token_expires_at" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "user_id" TEXT NOT NULL,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analysis" (
    "id" TEXT NOT NULL,
    "status" "analysis_status" NOT NULL DEFAULT 'pending',
    "title" TEXT,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "user_id" TEXT NOT NULL,

    CONSTRAINT "analysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "uploaded_file" (
    "id" TEXT NOT NULL,
    "type" "uploaded_file_type" NOT NULL,
    "storage_key" TEXT NOT NULL,
    "original_file_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "checksum" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "analysis_id" TEXT NOT NULL,

    CONSTRAINT "uploaded_file_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklist_item" (
    "id" TEXT NOT NULL,
    "row_index" INTEGER NOT NULL,
    "requirement_code" TEXT,
    "description" TEXT NOT NULL,
    "company_type" TEXT NOT NULL,
    "raw_row_data" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "analysis_id" TEXT NOT NULL,

    CONSTRAINT "checklist_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_page" (
    "id" TEXT NOT NULL,
    "page_number" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uploaded_file_id" TEXT NOT NULL,

    CONSTRAINT "document_page_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_chunk" (
    "id" TEXT NOT NULL,
    "chunk_index" INTEGER NOT NULL,
    "page_number" INTEGER NOT NULL,
    "start_offset" INTEGER,
    "end_offset" INTEGER,
    "content" TEXT NOT NULL,
    "embedding" vector(1536),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "document_page_id" TEXT NOT NULL,

    CONSTRAINT "document_chunk_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "check_result" (
    "id" TEXT NOT NULL,
    "status" "check_result_status" NOT NULL,
    "reasoning" TEXT NOT NULL,
    "confidence" REAL NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "checklist_item_id" TEXT NOT NULL,
    "analysis_id" TEXT NOT NULL,
    "ai_run_id" TEXT,

    CONSTRAINT "check_result_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evidence_reference" (
    "id" TEXT NOT NULL,
    "page_number" INTEGER NOT NULL,
    "quote" TEXT NOT NULL,
    "start_offset" INTEGER,
    "end_offset" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "check_result_id" TEXT NOT NULL,
    "document_chunk_id" TEXT NOT NULL,

    CONSTRAINT "evidence_reference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_run" (
    "id" TEXT NOT NULL,
    "provider" "ai_provider" NOT NULL,
    "model" TEXT NOT NULL,
    "prompt_version" TEXT NOT NULL,
    "status" "ai_run_status" NOT NULL DEFAULT 'queued',
    "input_tokens" INTEGER,
    "output_tokens" INTEGER,
    "latency_ms" INTEGER,
    "error_message" TEXT,
    "request_payload" JSONB,
    "response_payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "analysis_id" TEXT NOT NULL,
    "checklist_item_id" TEXT,

    CONSTRAINT "ai_run_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE INDEX "session_user_id_idx" ON "session"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "session_token_key" ON "session"("token");

-- CreateIndex
CREATE INDEX "account_user_id_idx" ON "account"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "account_provider_id_account_id_key" ON "account"("provider_id", "account_id");

-- CreateIndex
CREATE INDEX "verification_identifier_idx" ON "verification"("identifier");

-- CreateIndex
CREATE INDEX "analysis_user_id_idx" ON "analysis"("user_id");

-- CreateIndex
CREATE INDEX "analysis_status_idx" ON "analysis"("status");

-- CreateIndex
CREATE INDEX "analysis_created_at_idx" ON "analysis"("created_at");

-- CreateIndex
CREATE INDEX "uploaded_file_analysis_id_idx" ON "uploaded_file"("analysis_id");

-- CreateIndex
CREATE INDEX "uploaded_file_type_idx" ON "uploaded_file"("type");

-- CreateIndex
CREATE INDEX "checklist_item_analysis_id_idx" ON "checklist_item"("analysis_id");

-- CreateIndex
CREATE INDEX "checklist_item_row_index_idx" ON "checklist_item"("row_index");

-- CreateIndex
CREATE INDEX "document_page_uploaded_file_id_idx" ON "document_page"("uploaded_file_id");

-- CreateIndex
CREATE UNIQUE INDEX "document_page_uploaded_file_id_page_number_key" ON "document_page"("uploaded_file_id", "page_number");

-- CreateIndex
CREATE INDEX "document_chunk_document_page_id_idx" ON "document_chunk"("document_page_id");

-- CreateIndex
CREATE INDEX "document_chunk_page_number_idx" ON "document_chunk"("page_number");

-- CreateIndex
CREATE INDEX "check_result_analysis_id_idx" ON "check_result"("analysis_id");

-- CreateIndex
CREATE INDEX "check_result_status_idx" ON "check_result"("status");

-- CreateIndex
CREATE INDEX "check_result_ai_run_id_idx" ON "check_result"("ai_run_id");

-- CreateIndex
CREATE UNIQUE INDEX "check_result_checklist_item_id_key" ON "check_result"("checklist_item_id");

-- CreateIndex
CREATE INDEX "evidence_reference_check_result_id_idx" ON "evidence_reference"("check_result_id");

-- CreateIndex
CREATE INDEX "evidence_reference_document_chunk_id_idx" ON "evidence_reference"("document_chunk_id");

-- CreateIndex
CREATE INDEX "ai_run_analysis_id_idx" ON "ai_run"("analysis_id");

-- CreateIndex
CREATE INDEX "ai_run_checklist_item_id_idx" ON "ai_run"("checklist_item_id");

-- CreateIndex
CREATE INDEX "ai_run_status_idx" ON "ai_run"("status");

-- CreateIndex
CREATE INDEX "ai_run_created_at_idx" ON "ai_run"("created_at");

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis" ADD CONSTRAINT "analysis_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uploaded_file" ADD CONSTRAINT "uploaded_file_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "analysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_item" ADD CONSTRAINT "checklist_item_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "analysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_page" ADD CONSTRAINT "document_page_uploaded_file_id_fkey" FOREIGN KEY ("uploaded_file_id") REFERENCES "uploaded_file"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_chunk" ADD CONSTRAINT "document_chunk_document_page_id_fkey" FOREIGN KEY ("document_page_id") REFERENCES "document_page"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "check_result" ADD CONSTRAINT "check_result_checklist_item_id_fkey" FOREIGN KEY ("checklist_item_id") REFERENCES "checklist_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "check_result" ADD CONSTRAINT "check_result_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "analysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "check_result" ADD CONSTRAINT "check_result_ai_run_id_fkey" FOREIGN KEY ("ai_run_id") REFERENCES "ai_run"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_reference" ADD CONSTRAINT "evidence_reference_check_result_id_fkey" FOREIGN KEY ("check_result_id") REFERENCES "check_result"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_reference" ADD CONSTRAINT "evidence_reference_document_chunk_id_fkey" FOREIGN KEY ("document_chunk_id") REFERENCES "document_chunk"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_run" ADD CONSTRAINT "ai_run_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "analysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_run" ADD CONSTRAINT "ai_run_checklist_item_id_fkey" FOREIGN KEY ("checklist_item_id") REFERENCES "checklist_item"("id") ON DELETE SET NULL ON UPDATE CASCADE;
