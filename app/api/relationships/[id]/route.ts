import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import type { PrismaError } from "@/app/types/errors";
import { validateUserId } from "@/app/lib/validation";

// PUT - Update relationship status (accept/reject/block)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Validate relationship ID
    if (!id || typeof id !== "string" || !validateUserId(id)) {
      return NextResponse.json(
        { error: "Invalid relationship ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { status } = body;

    if (
      !status ||
      typeof status !== "string" ||
      !["ACCEPTED", "PENDING", "BLOCKED"].includes(status)
    ) {
      return NextResponse.json(
        { error: "Valid status is required" },
        { status: 400 }
      );
    }

    // Check if relationship exists and user has permission
    const relationship = await prisma.relationship.findUnique({
      where: { id },
    });

    if (!relationship) {
      return NextResponse.json(
        { error: "Relationship not found" },
        { status: 404 }
      );
    }

    // Authorization checks
    const isRequester = relationship.requesterId === session.user.id;
    const isAddressee = relationship.addresseeId === session.user.id;

    if (!isRequester && !isAddressee) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Only the addressee can accept/reject
    if (status === "ACCEPTED" && !isAddressee) {
      return NextResponse.json(
        { error: "Only the recipient can accept requests" },
        { status: 403 }
      );
    }

    // Determine action type
    let action:
      | "REQUEST_ACCEPTED"
      | "REQUEST_REJECTED"
      | "REQUEST_CANCELLED"
      | "RELATIONSHIP_BLOCKED"
      | "RELATIONSHIP_UNBLOCKED";
    if (status === "ACCEPTED") {
      action = "REQUEST_ACCEPTED";
    } else if (status === "PENDING" && relationship.status === "BLOCKED") {
      action = "RELATIONSHIP_UNBLOCKED";
    } else if (status === "BLOCKED") {
      action = "RELATIONSHIP_BLOCKED";
    } else if (isRequester && relationship.status === "PENDING") {
      action = "REQUEST_CANCELLED";
    } else {
      action = "REQUEST_REJECTED";
    }

    const previousStatus = relationship.status;

    const updated = await prisma.relationship.update({
      where: { id },
      data: {
        status,
        activities: {
          create: {
            action,
            performedById: session.user.id,
            previousStatus,
            newStatus: status,
          },
        },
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
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Update relationship error:", error);

    const prismaError = error as PrismaError;

    if (prismaError.code === "P2025") {
      return NextResponse.json(
        { error: "Relationship not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "Failed to update relationship. Please try again." },
      { status: 500 }
    );
  }
}

// DELETE - Delete relationship
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Validate relationship ID
    if (!id || typeof id !== "string" || !validateUserId(id)) {
      return NextResponse.json(
        { error: "Invalid relationship ID" },
        { status: 400 }
      );
    }

    const relationship = await prisma.relationship.findUnique({
      where: { id },
    });

    if (!relationship) {
      return NextResponse.json(
        { error: "Relationship not found" },
        { status: 404 }
      );
    }

    // Check if user is part of this relationship
    if (
      relationship.requesterId !== session.user.id &&
      relationship.addresseeId !== session.user.id
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Create activity record before deletion
    await prisma.relationshipActivity.create({
      data: {
        relationshipId: id,
        action: "RELATIONSHIP_REMOVED",
        performedById: session.user.id,
        previousStatus: relationship.status,
        newStatus: null,
      },
    });

    await prisma.relationship.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Relationship deleted" });
  } catch (error) {
    console.error("Delete relationship error:", error);

    const prismaError = error as PrismaError;

    if (prismaError.code === "P2025") {
      return NextResponse.json(
        { error: "Relationship not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "Failed to delete relationship. Please try again." },
      { status: 500 }
    );
  }
}
