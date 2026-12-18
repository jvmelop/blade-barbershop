ALTER TABLE "user" ADD COLUMN "professionalId" INTEGER;
CREATE UNIQUE INDEX "user_professionalId_key" ON "user"("professionalId");
ALTER TABLE "user" ADD CONSTRAINT "user_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "professional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Preserve the documented demo barber when its matching demo professional exists.
UPDATE "user" SET "professionalId" = 1
WHERE "email" = 'jhonny@barbersblade.app' AND "isBarber" = true
  AND EXISTS (SELECT 1 FROM "professional" WHERE "id" = 1 AND "name" = 'Jhonny Blade');
