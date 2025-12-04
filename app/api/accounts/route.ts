import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import type { PrismaError } from "@/app/types/errors";
import { sanitizeString, sanitizeURL, validateURL } from "@/app/lib/validation";

// GET - Retrieve user's account
export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const account = await prisma.account.findUnique({
      where: { userId: session.user.id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            createdAt: true,
          },
        },
      },
    });

    if (!account) {
      // Create account if it doesn't exist
      const newAccount = await prisma.account.create({
        data: {
          userId: session.user.id,
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              createdAt: true,
            },
          },
        },
      });
      return NextResponse.json(newAccount);
    }

    return NextResponse.json(account);
  } catch (error) {
    console.error("Get account error:", error);

    const prismaError = error as PrismaError;

    if (prismaError.code === "P2025") {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    return NextResponse.json(
      { error: "Failed to retrieve account. Please try again." },
      { status: 500 }
    );
  }
}

// PUT - Update user's account
export async function PUT(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { bio, location, website, avatar, metadata } = body;

    // Validate and sanitize inputs
    const sanitizedBio =
      bio !== undefined ? sanitizeString(bio, 500) : undefined;
    const sanitizedLocation =
      location !== undefined ? sanitizeString(location, 100) : undefined;

    let sanitizedWebsite =
      website !== undefined ? sanitizeURL(website) : undefined;
    if (website && !sanitizedWebsite) {
      return NextResponse.json(
        { error: "Invalid website URL format" },
        { status: 400 }
      );
    }

    let sanitizedAvatar =
      avatar !== undefined ? sanitizeURL(avatar) : undefined;
    if (avatar && !sanitizedAvatar) {
      return NextResponse.json(
        { error: "Invalid avatar URL format" },
        { status: 400 }
      );
    }

    const account = await prisma.account.update({
      where: { userId: session.user.id },
      data: {
        bio: sanitizedBio,
        location: sanitizedLocation,
        website: sanitizedWebsite,
        avatar: sanitizedAvatar,
        metadata:
          metadata !== undefined && typeof metadata === "object"
            ? metadata
            : undefined,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            createdAt: true,
          },
        },
      },
    });

    return NextResponse.json(account);
  } catch (error) {
    console.error("Update account error:", error);

    const prismaError = error as PrismaError;

    if (prismaError.code === "P2025") {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    return NextResponse.json(
      { error: "Failed to update account. Please try again." },
      { status: 500 }
    );
  }
}
