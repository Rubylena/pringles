import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

// GET - Get activity history for a relationship
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Verify user has access to this relationship
    const relationship = await prisma.relationship.findUnique({
      where: { id },
    });

    if (!relationship) {
      return NextResponse.json(
        { error: "Relationship not found" },
        { status: 404 }
      );
    }

    if (
      relationship.requesterId !== session.user.id &&
      relationship.addresseeId !== session.user.id
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const activities = await prisma.relationshipActivity.findMany({
      where: { relationshipId: id },
      include: {
        performedBy: {
          select: {
            id: true,
            email: true,
            name: true,
            account: {
              select: {
                avatar: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(activities);
  } catch (error) {
    console.error("Get activities error:", error);
    return NextResponse.json(
      { error: "Failed to load activity history" },
      { status: 500 }
    );
  }
}
