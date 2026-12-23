-- The tables sequelize.sync() created for the original (same names, column order, types, nullability, keys and
-- foreign-key actions), written as the migration drizzle-kit generates from db/schema.js.
CREATE TABLE "Users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" varchar(255),
	"username" varchar(255),
	"bio" text,
	"image" text,
	"password" varchar(255),
	"createdAt" timestamp with time zone NOT NULL,
	"updatedAt" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Articles" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(255),
	"title" varchar(255),
	"description" text,
	"body" text,
	"createdAt" timestamp with time zone NOT NULL,
	"updatedAt" timestamp with time zone NOT NULL,
	"userId" integer
);
--> statement-breakpoint
CREATE TABLE "Comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"body" text,
	"createdAt" timestamp with time zone NOT NULL,
	"updatedAt" timestamp with time zone NOT NULL,
	"articleId" integer,
	"userId" integer
);
--> statement-breakpoint
CREATE TABLE "Tags" (
	"name" varchar(255) PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE "TagList" (
	"articleId" integer NOT NULL,
	"tagName" varchar(255) NOT NULL,
	CONSTRAINT "TagList_pkey" PRIMARY KEY("articleId","tagName")
);
--> statement-breakpoint
CREATE TABLE "Favorites" (
	"articleId" integer NOT NULL,
	"userId" integer NOT NULL,
	CONSTRAINT "Favorites_pkey" PRIMARY KEY("articleId","userId")
);
--> statement-breakpoint
CREATE TABLE "Followers" (
	"userId" integer NOT NULL,
	"followerId" integer NOT NULL,
	CONSTRAINT "Followers_pkey" PRIMARY KEY("userId","followerId")
);
--> statement-breakpoint
ALTER TABLE "Articles" ADD CONSTRAINT "Articles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "Comments" ADD CONSTRAINT "Comments_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "public"."Articles"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "Comments" ADD CONSTRAINT "Comments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "TagList" ADD CONSTRAINT "TagList_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "public"."Articles"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "TagList" ADD CONSTRAINT "TagList_tagName_fkey" FOREIGN KEY ("tagName") REFERENCES "public"."Tags"("name") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "Favorites" ADD CONSTRAINT "Favorites_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "public"."Articles"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "Favorites" ADD CONSTRAINT "Favorites_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "Followers" ADD CONSTRAINT "Followers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "Followers" ADD CONSTRAINT "Followers_followerId_fkey" FOREIGN KEY ("followerId") REFERENCES "public"."Users"("id") ON DELETE cascade ON UPDATE cascade;
