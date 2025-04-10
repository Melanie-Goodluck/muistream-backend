-- AlterTable
ALTER TABLE "Movie" ADD COLUMN     "isAction" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isComedy" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isDrama" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isHorror" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "rentalEndDate" TIMESTAMP(3),
ADD COLUMN     "rentalStartDate" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "TvShow" ADD COLUMN     "isAction" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isComedy" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isDrama" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isHorror" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isVip" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "verificationToken" TEXT;

-- CreateTable
CREATE TABLE "CastMember" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "character" TEXT,
    "profilePath" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CastMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Rating" (
    "id" SERIAL NOT NULL,
    "value" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "mediaType" TEXT NOT NULL,
    "movieId" INTEGER,
    "tvShowId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Rating_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comment" (
    "id" SERIAL NOT NULL,
    "content" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "mediaType" TEXT NOT NULL,
    "movieId" INTEGER,
    "tvShowId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Comment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Favorite" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "mediaType" TEXT NOT NULL,
    "movieId" INTEGER,
    "tvShowId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Favorite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_CastMemberToMovie" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_CastMemberToMovie_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_CastMemberToTvShow" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_CastMemberToTvShow_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "CastMember_name_idx" ON "CastMember"("name");

-- CreateIndex
CREATE INDEX "Rating_userId_idx" ON "Rating"("userId");

-- CreateIndex
CREATE INDEX "Rating_movieId_idx" ON "Rating"("movieId");

-- CreateIndex
CREATE INDEX "Rating_tvShowId_idx" ON "Rating"("tvShowId");

-- CreateIndex
CREATE UNIQUE INDEX "Rating_userId_movieId_mediaType_key" ON "Rating"("userId", "movieId", "mediaType");

-- CreateIndex
CREATE UNIQUE INDEX "Rating_userId_tvShowId_mediaType_key" ON "Rating"("userId", "tvShowId", "mediaType");

-- CreateIndex
CREATE INDEX "Comment_userId_idx" ON "Comment"("userId");

-- CreateIndex
CREATE INDEX "Comment_movieId_idx" ON "Comment"("movieId");

-- CreateIndex
CREATE INDEX "Comment_tvShowId_idx" ON "Comment"("tvShowId");

-- CreateIndex
CREATE INDEX "Favorite_userId_idx" ON "Favorite"("userId");

-- CreateIndex
CREATE INDEX "Favorite_movieId_idx" ON "Favorite"("movieId");

-- CreateIndex
CREATE INDEX "Favorite_tvShowId_idx" ON "Favorite"("tvShowId");

-- CreateIndex
CREATE UNIQUE INDEX "Favorite_userId_movieId_mediaType_key" ON "Favorite"("userId", "movieId", "mediaType");

-- CreateIndex
CREATE UNIQUE INDEX "Favorite_userId_tvShowId_mediaType_key" ON "Favorite"("userId", "tvShowId", "mediaType");

-- CreateIndex
CREATE INDEX "_CastMemberToMovie_B_index" ON "_CastMemberToMovie"("B");

-- CreateIndex
CREATE INDEX "_CastMemberToTvShow_B_index" ON "_CastMemberToTvShow"("B");

-- CreateIndex
CREATE INDEX "Payment_rentalEndDate_idx" ON "Payment"("rentalEndDate");

-- AddForeignKey
ALTER TABLE "Rating" ADD CONSTRAINT "Rating_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Rating" ADD CONSTRAINT "Rating_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Rating" ADD CONSTRAINT "Rating_tvShowId_fkey" FOREIGN KEY ("tvShowId") REFERENCES "TvShow"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_tvShowId_fkey" FOREIGN KEY ("tvShowId") REFERENCES "TvShow"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_tvShowId_fkey" FOREIGN KEY ("tvShowId") REFERENCES "TvShow"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CastMemberToMovie" ADD CONSTRAINT "_CastMemberToMovie_A_fkey" FOREIGN KEY ("A") REFERENCES "CastMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CastMemberToMovie" ADD CONSTRAINT "_CastMemberToMovie_B_fkey" FOREIGN KEY ("B") REFERENCES "Movie"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CastMemberToTvShow" ADD CONSTRAINT "_CastMemberToTvShow_A_fkey" FOREIGN KEY ("A") REFERENCES "CastMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CastMemberToTvShow" ADD CONSTRAINT "_CastMemberToTvShow_B_fkey" FOREIGN KEY ("B") REFERENCES "TvShow"("id") ON DELETE CASCADE ON UPDATE CASCADE;
