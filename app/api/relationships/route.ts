import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import type { PrismaError } from "@/app/types/errors";
import { validateUserId } from "@/app/lib/validation";

// GET - Get all relationships (friends/followers)
export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type"); // "sent", "received", "accepted", "all"

    const userId = session.user.id;

    let relationships;

    switch (type) {
      case "sent":
        relationships = await prisma.relationship.findMany({
          where: { requesterId: userId },
          include: {
            requester: {
              select: {
                id: true,
                email: true,
                name: true,
                account: {
                  select: {
                    bio: true,
                    avatar: true,
                  },
                },
              },
            },
            addressee: {
              select: {
                id: true,
                email: true,
                name: true,
                account: {
                  select: {
                    bio: true,
                    avatar: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        });
        break;
      case "received":
        relationships = await prisma.relationship.findMany({
          where: { addresseeId: userId },
          include: {
            requester: {
              select: {
                id: true,
                email: true,
                name: true,
                account: {
                  select: {
                    bio: true,
                    avatar: true,
                  },
                },
              },
            },
            addressee: {
              select: {
                id: true,
                email: true,
                name: true,
                account: {
                  select: {
                    bio: true,
                    avatar: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        });
        break;
      case "accepted":
        relationships = await prisma.relationship.findMany({
          where: {
            status: "ACCEPTED",
            OR: [{ requesterId: userId }, { addresseeId: userId }],
          },
          include: {
            requester: {
              select: {
                id: true,
                email: true,
                name: true,
                account: {
                  select: {
                    bio: true,
                    avatar: true,
                  },
                },
              },
            },
            addressee: {
              select: {
                id: true,
                email: true,
                name: true,
                account: {
                  select: {
                    bio: true,
                    avatar: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        });
        break;
      default:
        relationships = await prisma.relationship.findMany({
          where: {
            OR: [{ requesterId: userId }, { addresseeId: userId }],
          },
          include: {
            requester: {
              select: {
                id: true,
                email: true,
                name: true,
                account: {
                  select: {
                    bio: true,
                    avatar: true,
                  },
                },
              },
            },
            addressee: {
              select: {
                id: true,
                email: true,
                name: true,
                account: {
                  select: {
                    bio: true,
                    avatar: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        });
    }

    return NextResponse.json(relationships);
  } catch (error) {
    console.error("Get relationships error:", error);
    return NextResponse.json(
      { error: "Failed to load relationships. Please try again." },
      { status: 500 }
    );
  }
}

// POST - Create a new relationship (send friend request)
export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { addresseeId } = body;

    if (!addresseeId || typeof addresseeId !== "string") {
      return NextResponse.json(
        { error: "Addressee ID is required" },
        { status: 400 }
      );
    }

    // Validate user ID format
    if (!validateUserId(addresseeId)) {
      return NextResponse.json(
        { error: "Invalid user ID format" },
        { status: 400 }
      );
    }

    if (addresseeId === session.user.id) {
      return NextResponse.json(
        { error: "Cannot send request to yourself" },
        { status: 400 }
      );
    }

    // Verify addressee exists
    const addressee = await prisma.user.findUnique({
      where: { id: addresseeId },
    });

    if (!addressee) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if relationship already exists
    const existing = await prisma.relationship.findFirst({
      where: {
        OR: [
          { requesterId: session.user.id, addresseeId },
          { requesterId: addresseeId, addresseeId: session.user.id },
        ],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Relationship already exists" },
        { status: 400 }
      );
    }

    // Create relationship first
    const relationship = await prisma.relationship.create({
      data: {
        requesterId: session.user.id,
        addresseeId,
        status: "PENDING",
      },
      include: {
        addressee: {
          select: {
            id: true,
            email: true,
            name: true,
            account: {
              select: {
                bio: true,
                avatar: true,
              },
            },
          },
        },
      },
    });

    // Create activity record (if Prisma client has been regenerated)
    // Note: Run `npm run prisma:generate` after migration to enable activity tracking
    try {
      // Check if relationshipActivity exists in Prisma client
      if ("relationshipActivity" in prisma) {
        const prismaWithActivity = prisma as typeof prisma & {
          relationshipActivity: {
            create: (args: {
              data: {
                relationshipId: string;
                action: string;
                performedById: string;
                previousStatus: null;
                newStatus: string;
              };
            }) => Promise<unknown>;
          };
        };
        await prismaWithActivity.relationshipActivity.create({
          data: {
            relationshipId: relationship.id,
            action: "REQUEST_SENT",
            performedById: session.user.id,
            previousStatus: null,
            newStatus: "PENDING",
          },
        });
      }
    } catch (activityError) {
      // Log error but don't fail the request if activity creation fails
      // This allows the feature to work even if migration hasn't been applied or client not regenerated
      console.warn(
        "Activity tracking not available (run 'npm run prisma:generate' to enable):",
        activityError
      );
    }

    return NextResponse.json(relationship, { status: 201 });
  } catch (error) {
    console.error("Create relationship error:", error);

    const prismaError = error as PrismaError;

    if (prismaError.code === "P2002") {
      return NextResponse.json(
        { error: "A relationship request already exists with this user." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to send friend request. Please try again." },
      { status: 500 }
    );
  }
}
