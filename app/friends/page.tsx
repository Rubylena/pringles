"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import ConfirmDialog from "../components/ConfirmDialog";
import { sanitizeSearchQuery } from "@/app/lib/validation";

interface User {
  id: string;
  email: string;
  name: string | null;
  account: {
    bio: string | null;
    avatar: string | null;
  } | null;
}

interface Relationship {
  id: string;
  status: "PENDING" | "ACCEPTED" | "BLOCKED";
  requester: User;
  addressee: User;
  createdAt: string;
}

interface Activity {
  id: string;
  action: string;
  performedBy: {
    id: string;
    email: string;
    name: string | null;
    account: {
      avatar: string | null;
    } | null;
  };
  previousStatus: string | null;
  newStatus: string | null;
  createdAt: string;
}

export default function FriendsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [activeTab, setActiveTab] = useState<
    "all" | "accepted" | "sent" | "received"
  >("all");
  const [loading, setLoading] = useState(true);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    variant?: "danger" | "primary" | "warning";
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
  });
  const [activities, setActivities] = useState<Record<string, Activity[]>>({});
  const [expandedRelationships, setExpandedRelationships] = useState<
    Set<string>
  >(new Set());

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }

    if (status === "authenticated") {
      fetchRelationships();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, router, activeTab]);

  const fetchRelationships = async () => {
    try {
      const type = activeTab === "all" ? "all" : activeTab;
      const response = await fetch(`/api/relationships?type=${type}`);
      if (response.ok) {
        const data = await response.json();
        setRelationships(data);
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to load relationships");
      }
    } catch (error) {
      console.error("Error fetching relationships:", error);
      toast.error("Failed to load relationships");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (query: string) => {
    const sanitized = sanitizeSearchQuery(query);
    setSearchQuery(sanitized);
    if (sanitized.length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await fetch(
        `/api/users/search?q=${encodeURIComponent(sanitized)}`
      );
      if (response.ok) {
        const data = await response.json();
        setSearchResults(data);
      }
    } catch (error) {
      console.error("Error searching users:", error);
    }
  };

  const fetchActivities = async (relationshipId: string) => {
    try {
      const response = await fetch(
        `/api/relationships/${relationshipId}/activities`
      );
      if (response.ok) {
        const data = await response.json();
        setActivities((prev) => ({
          ...prev,
          [relationshipId]: data,
        }));
      }
    } catch (error) {
      console.error("Error fetching activities:", error);
    }
  };

  const toggleActivityHistory = (relationshipId: string) => {
    const newExpanded = new Set(expandedRelationships);
    if (newExpanded.has(relationshipId)) {
      newExpanded.delete(relationshipId);
    } else {
      newExpanded.add(relationshipId);
      if (!activities[relationshipId]) {
        fetchActivities(relationshipId);
      }
    }
    setExpandedRelationships(newExpanded);
  };

  const sendFriendRequest = async (userId: string) => {
    try {
      const response = await fetch("/api/relationships", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ addresseeId: userId }),
      });

      if (response.ok) {
        toast.success("Friend request sent!");
        fetchRelationships();
        setSearchQuery("");
        setSearchResults([]);
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to send request");
      }
    } catch (error) {
      console.error("Error sending request:", error);
      toast.error("An error occurred");
    }
  };

  const handleSendFriendRequestClick = (user: User) => {
    setConfirmDialog({
      isOpen: true,
      title: "Send Friend Request",
      message: `Are you sure you want to send a friend request to ${
        user.name || user.email
      }?`,
      confirmText: "Send Request",
      cancelText: "Cancel",
      variant: "primary",
      onConfirm: () => {
        setConfirmDialog({ ...confirmDialog, isOpen: false });
        sendFriendRequest(user.id);
      },
    });
  };

  const updateRelationship = async (
    relationshipId: string,
    newStatus: string
  ) => {
    try {
      const response = await fetch(`/api/relationships/${relationshipId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        const message =
          newStatus === "ACCEPTED"
            ? "Friend request accepted!"
            : "Request rejected";
        toast.success(message);
        fetchRelationships();
        // Refresh activities if expanded
        if (expandedRelationships.has(relationshipId)) {
          fetchActivities(relationshipId);
        }
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to update relationship");
      }
    } catch (error) {
      console.error("Error updating relationship:", error);
      toast.error("An error occurred");
    }
  };

  const handleAcceptClick = (relationship: Relationship, otherUser: User) => {
    setConfirmDialog({
      isOpen: true,
      title: "Accept Friend Request",
      message: `Are you sure you want to accept the friend request from ${
        otherUser.name || otherUser.email
      }?`,
      confirmText: "Accept",
      cancelText: "Cancel",
      variant: "primary",
      onConfirm: () => {
        setConfirmDialog({ ...confirmDialog, isOpen: false });
        updateRelationship(relationship.id, "ACCEPTED");
      },
    });
  };

  const handleRejectClick = (relationship: Relationship, otherUser: User) => {
    setConfirmDialog({
      isOpen: true,
      title: "Reject Friend Request",
      message: `Are you sure you want to reject the friend request from ${
        otherUser.name || otherUser.email
      }?`,
      confirmText: "Reject",
      cancelText: "Cancel",
      variant: "warning",
      onConfirm: () => {
        setConfirmDialog({ ...confirmDialog, isOpen: false });
        deleteRelationship(relationship.id);
      },
    });
  };

  const deleteRelationship = async (relationshipId: string) => {
    try {
      const response = await fetch(`/api/relationships/${relationshipId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        toast.success("Relationship removed");
        fetchRelationships();
        // Remove from expanded if open
        const newExpanded = new Set(expandedRelationships);
        newExpanded.delete(relationshipId);
        setExpandedRelationships(newExpanded);
        // Remove activities
        setActivities((prev) => {
          const newActivities = { ...prev };
          delete newActivities[relationshipId];
          return newActivities;
        });
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to delete relationship");
      }
    } catch (error) {
      console.error("Error deleting relationship:", error);
      toast.error("An error occurred");
    }
  };

  const handleDeleteClick = (
    relationship: Relationship,
    otherUser: User,
    actionLabel: string
  ) => {
    setConfirmDialog({
      isOpen: true,
      title:
        actionLabel === "Cancel" ? "Cancel Friend Request" : "Remove Friend",
      message:
        actionLabel === "Cancel"
          ? `Are you sure you want to cancel the friend request to ${
              otherUser.name || otherUser.email
            }?`
          : `Are you sure you want to remove ${
              otherUser.name || otherUser.email
            } from your friends? This action cannot be undone.`,
      confirmText: actionLabel,
      cancelText: "Cancel",
      variant: "danger",
      onConfirm: () => {
        setConfirmDialog({ ...confirmDialog, isOpen: false });
        deleteRelationship(relationship.id);
      },
    });
  };

  const getOtherUser = (relationship: Relationship): User | null => {
    // Now both requester and addressee are always included in API responses
    // Determine which one is the "other" user (not the current user)
    if (relationship.requester?.id === session?.user.id) {
      return relationship.addressee || null;
    }
    if (relationship.addressee?.id === session?.user.id) {
      return relationship.requester || null;
    }
    // Fallback - return whichever is available
    return relationship.addressee || relationship.requester || null;
  };

  if (status === "loading" || loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-lg">Loading...</div>
        </div>
      </>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                Friends & Connections
              </h1>
              <Link
                href="/dashboard"
                className="flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              >
                <svg
                  className="w-5 h-5 mr-1"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 19l-7-7m0 0l7-7m-7 7h18"
                  />
                </svg>
                Back to Dashboard
              </Link>
            </div>

            {/* Search Section */}
            <div className="mb-6">
              <label htmlFor="user-search" className="sr-only">
                Search users by email or name
              </label>
              <input
                id="user-search"
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search users by email or name..."
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-md text-gray-900 dark:text-white bg-white dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                aria-label="Search users by email or name"
              />
              {searchResults.length > 0 && (
                <div
                  className="mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg"
                  role="listbox"
                  aria-label="Search results"
                >
                  {searchResults.map((user) => (
                    <div
                      key={user.id}
                      className="p-4 border-b border-gray-200 dark:border-gray-700 last:border-b-0 flex justify-between items-center"
                      role="option"
                      aria-selected="false"
                    >
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {user.name || user.email}
                        </p>
                        {user.account?.bio && (
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {user.account.bio}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => handleSendFriendRequestClick(user)}
                        className="px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-xs sm:text-sm w-full sm:w-auto focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        aria-label={`Send friend request to ${
                          user.name || user.email
                        }`}
                      >
                        Add Friend
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200 dark:border-gray-700 mb-6 overflow-x-auto">
              <nav
                className="-mb-px flex space-x-4 sm:space-x-8 min-w-max sm:min-w-0"
                role="tablist"
                aria-label="Relationship filters"
              >
                {[
                  { id: "all", label: "All" },
                  { id: "accepted", label: "Friends" },
                  { id: "sent", label: "Sent Requests" },
                  { id: "received", label: "Received Requests" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() =>
                      setActiveTab(
                        tab.id as "all" | "accepted" | "sent" | "received"
                      )
                    }
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    aria-controls={`tabpanel-${tab.id}`}
                    className={`py-2 px-1 border-b-2 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-t ${
                      activeTab === tab.id
                        ? "border-blue-500 text-blue-600 dark:text-blue-400"
                        : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Relationships List */}
            <div
              className="space-y-4"
              role="region"
              aria-label="Relationships list"
            >
              {relationships.length === 0 ? (
                <p
                  className="text-gray-500 dark:text-gray-400 text-center py-8"
                  role="status"
                >
                  No relationships found.
                </p>
              ) : (
                relationships.map((relationship) => {
                  const otherUser = getOtherUser(relationship);
                  // Check if current user is the requester - handle cases where requester might not be included
                  const isRequester =
                    relationship.requester?.id === session.user.id ||
                    (activeTab === "sent" &&
                      relationship.addressee?.id !== session.user.id);

                  if (!otherUser) {
                    return null;
                  }

                  const isExpanded = expandedRelationships.has(relationship.id);
                  const relationshipActivities =
                    activities[relationship.id] || [];

                  return (
                    <div
                      key={relationship.id}
                      className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                    >
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div className="flex items-center space-x-4 flex-1 min-w-0">
                          {otherUser.account?.avatar ? (
                            <div className="relative w-12 h-12 shrink-0">
                              <Image
                                src={otherUser.account.avatar}
                                alt={`${
                                  otherUser.name || otherUser.email
                                }'s avatar`}
                                width={48}
                                height={48}
                                className="rounded-full"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                  const fallback = e.currentTarget.parentElement
                                    ?.nextElementSibling as HTMLElement;
                                  if (fallback) fallback.style.display = "flex";
                                }}
                              />
                            </div>
                          ) : null}
                          <div
                            className={`w-12 h-12 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center shrink-0 ${
                              otherUser.account?.avatar ? "hidden" : ""
                            }`}
                          >
                            <span
                              className="text-gray-600 dark:text-gray-300"
                              aria-hidden="true"
                            >
                              {(otherUser.name ||
                                otherUser.email)?.[0]?.toUpperCase() || "?"}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-gray-900 dark:text-white truncate">
                              {otherUser.name || otherUser.email}
                            </p>
                            {otherUser.account?.bio && (
                              <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                                {otherUser.account.bio}
                              </p>
                            )}
                            <p className="text-xs text-gray-400 dark:text-gray-500">
                              Status:{" "}
                              <span className="capitalize">
                                {relationship.status.toLowerCase()}
                              </span>
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                          {relationship.status === "PENDING" &&
                            !isRequester && (
                              <>
                                <button
                                  onClick={() =>
                                    handleAcceptClick(relationship, otherUser)
                                  }
                                  className="px-3 sm:px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-xs sm:text-sm flex-1 sm:flex-none focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                                  aria-label={`Accept friend request from ${
                                    otherUser.name || otherUser.email
                                  }`}
                                >
                                  Accept
                                </button>
                                <button
                                  onClick={() =>
                                    handleRejectClick(relationship, otherUser)
                                  }
                                  className="px-3 sm:px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-xs sm:text-sm flex-1 sm:flex-none focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                                  aria-label={`Reject friend request from ${
                                    otherUser.name || otherUser.email
                                  }`}
                                >
                                  Reject
                                </button>
                              </>
                            )}
                          {relationship.status === "ACCEPTED" && (
                            <button
                              onClick={() =>
                                handleDeleteClick(
                                  relationship,
                                  otherUser,
                                  "Remove"
                                )
                              }
                              className="px-3 sm:px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-xs sm:text-sm w-full sm:w-auto focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                              aria-label={`Remove ${
                                otherUser.name || otherUser.email
                              } from friends`}
                            >
                              Remove
                            </button>
                          )}
                          {relationship.status === "PENDING" && isRequester && (
                            <button
                              onClick={() =>
                                handleDeleteClick(
                                  relationship,
                                  otherUser,
                                  "Cancel"
                                )
                              }
                              className="px-3 sm:px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 text-xs sm:text-sm w-full sm:w-auto focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                              aria-label={`Cancel friend request to ${
                                otherUser.name || otherUser.email
                              }`}
                            >
                              Cancel
                            </button>
                          )}
                          <button
                            onClick={() =>
                              toggleActivityHistory(relationship.id)
                            }
                            className="px-3 sm:px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                            aria-label={
                              isExpanded
                                ? "Hide activity history"
                                : "Show activity history"
                            }
                            aria-expanded={isExpanded}
                          >
                            {isExpanded ? "Hide History" : "View History"}
                          </button>
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                            Activity History
                          </h3>
                          {relationshipActivities.length === 0 ? (
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              No activity history available.
                            </p>
                          ) : (
                            <div
                              className="space-y-2"
                              role="list"
                              aria-label="Activity history"
                            >
                              {relationshipActivities.map((activity) => {
                                const actionLabels: Record<string, string> = {
                                  REQUEST_SENT: "Friend request sent",
                                  REQUEST_ACCEPTED: "Friend request accepted",
                                  REQUEST_REJECTED: "Friend request rejected",
                                  REQUEST_CANCELLED: "Friend request cancelled",
                                  RELATIONSHIP_REMOVED: "Relationship removed",
                                  RELATIONSHIP_BLOCKED: "Relationship blocked",
                                  RELATIONSHIP_UNBLOCKED:
                                    "Relationship unblocked",
                                };
                                const isCurrentUser =
                                  activity.performedBy.id === session.user.id;
                                const actionLabel =
                                  actionLabels[activity.action] ||
                                  activity.action;
                                const date = new Date(
                                  activity.createdAt
                                ).toLocaleString();

                                return (
                                  <div
                                    key={activity.id}
                                    className="flex items-start space-x-3 p-2 bg-gray-50 dark:bg-gray-900 rounded"
                                    role="listitem"
                                  >
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm text-gray-900 dark:text-white">
                                        <span className="font-medium">
                                          {isCurrentUser
                                            ? "You"
                                            : activity.performedBy.name ||
                                              activity.performedBy.email}
                                        </span>{" "}
                                        {actionLabel.toLowerCase()}
                                      </p>
                                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                        {date}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmText={confirmDialog.confirmText}
        cancelText={confirmDialog.cancelText}
        confirmVariant={confirmDialog.variant}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => {
          setConfirmDialog({ ...confirmDialog, isOpen: false });
        }}
      />
    </>
  );
}
