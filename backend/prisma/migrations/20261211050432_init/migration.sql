-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('CUSTOMER', 'ADMIN');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED', 'CANCELLED');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'CUSTOMER',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" UUID NOT NULL,
    "eventCode" VARCHAR(50) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "venue" VARCHAR(200) NOT NULL,
    "category" VARCHAR(80) NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "ticketPricePaise" INTEGER NOT NULL,
    "totalSeats" INTEGER NOT NULL,
    "availableSeats" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "ticketCount" INTEGER NOT NULL,
    "totalPricePaise" INTEGER NOT NULL,
    "bookedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Event_eventCode_key" ON "Event"("eventCode");

-- CreateIndex
CREATE INDEX "Event_startsAt_idx" ON "Event"("startsAt");

-- CreateIndex
CREATE INDEX "Event_category_idx" ON "Event"("category");

-- CreateIndex
CREATE INDEX "Event_venue_idx" ON "Event"("venue");

-- CreateIndex
CREATE INDEX "Event_ticketPricePaise_idx" ON "Event"("ticketPricePaise");

-- CreateIndex
CREATE INDEX "Booking_userId_bookedAt_idx" ON "Booking"("userId", "bookedAt");

-- CreateIndex
CREATE INDEX "Booking_eventId_idx" ON "Booking"("eventId");

-- CreateIndex
CREATE INDEX "Booking_status_idx" ON "Booking"("status");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Event seat counts cannot be negative.
ALTER TABLE "Event"
ADD CONSTRAINT "Event_totalSeats_nonnegative_check"
CHECK ("totalSeats" >= 0);

ALTER TABLE "Event"
ADD CONSTRAINT "Event_availableSeats_nonnegative_check"
CHECK ("availableSeats" >= 0);

ALTER TABLE "Event"
ADD CONSTRAINT "Event_availableSeats_not_exceed_total_check"
CHECK ("availableSeats" <= "totalSeats");

-- Ticket prices cannot be negative.
ALTER TABLE "Event"
ADD CONSTRAINT "Event_ticketPricePaise_nonnegative_check"
CHECK ("ticketPricePaise" >= 0);

-- A booking must contain at least one ticket.
ALTER TABLE "Booking"
ADD CONSTRAINT "Booking_ticketCount_positive_check"
CHECK ("ticketCount" >= 1);

ALTER TABLE "Booking"
ADD CONSTRAINT "Booking_totalPricePaise_nonnegative_check"
CHECK ("totalPricePaise" >= 0);