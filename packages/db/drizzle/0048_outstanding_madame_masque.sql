ALTER TABLE "user_preferences" ALTER COLUMN "light_palette" SET DEFAULT 'conti';--> statement-breakpoint
ALTER TABLE "user_preferences" ALTER COLUMN "dark_palette" SET DEFAULT 'conti';
--> statement-breakpoint
UPDATE "user_preferences" SET "light_palette" = 'conti' WHERE "light_palette" = 'openmonetis';--> statement-breakpoint
UPDATE "user_preferences" SET "dark_palette" = 'conti' WHERE "dark_palette" = 'openmonetis';
