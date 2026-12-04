ALTER TABLE "usuarios" ADD COLUMN "dni" text;--> statement-breakpoint
CREATE UNIQUE INDEX "usuarios_dni_unico" ON "usuarios" USING btree ("dni") WHERE "usuarios"."dni" is not null;