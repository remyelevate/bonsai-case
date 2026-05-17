-- AlterEnum: remove sra_checklist_excel from uploaded_file_type
CREATE TYPE "uploaded_file_type_new" AS ENUM ('annual_account_pdf');
ALTER TABLE "uploaded_file" ALTER COLUMN "type" TYPE "uploaded_file_type_new" USING ("type"::text::"uploaded_file_type_new");
DROP TYPE "uploaded_file_type";
ALTER TYPE "uploaded_file_type_new" RENAME TO "uploaded_file_type";

-- AlterTable: store checklist reference on analysis
ALTER TABLE "analysis" ADD COLUMN "checklist_version" TEXT;
ALTER TABLE "analysis" ADD COLUMN "checklist_source_name" TEXT;
