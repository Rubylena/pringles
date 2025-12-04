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
    location: string | null;
  } | null;
  createdAt: string;
}

export default function UsersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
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

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }

    if (status === "authenticated") {
      fetchUsers();
    }
  }, [status, router]);

  const fetchUsers = async () => {
    try {
      const response = await fetch("/api/users");
      if (response.ok) {
        const data = await response.json();
        setUsers(data);
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to load users");
      }
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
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
        fetchUsers();
      } else {
        const data = await response
          .json()
          .catch(() => ({ error: "Unknown error" }));
        console.error("Friend request error:", data);
        toast.error(data.error || "Failed to send request");
      }
    } catch (error) {
      console.error("Error sending request:", error);
      toast.error("An error occurred while sending the request");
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

  const filteredUsers = users.filter((user) => {
    if (user.id === session?.user.id) return false;
    if (!searchQuery) return true;
    const query = sanitizeSearchQuery(searchQuery).toLowerCase();
    return (
      user.email.toLowerCase().includes(query) ||
      (user.name && user.name.toLowerCase().includes(query))
    );
  });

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
                All Users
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
                <span className="hidden sm:inline">Back to Dashboard</span>
                <span className="sm:hidden">Back</span>
              </Link>
            </div>

            {/* Search */}
            <div className="mb-6">
              <label htmlFor="user-search" className="sr-only">
                Search users by email or name
              </label>
              <input
                id="user-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users by email or name..."
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-md text-gray-900 dark:text-white bg-white dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                aria-label="Search users by email or name"
              />
            </div>

            {/* Users List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredUsers.length === 0 ? (
                <div className="col-span-full text-center py-8">
                  <p className="text-gray-500 dark:text-gray-400">
                    {searchQuery
                      ? "No users found matching your search."
                      : "No users found."}
                  </p>
                </div>
              ) : (
                filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start space-x-4">
                      {user.account?.avatar ? (
                        <div className="relative w-12 h-12 shrink-0">
                          <Image
                            src={user.account.avatar}
                            alt={`${user.name || user.email}'s avatar`}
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
                          user.account?.avatar ? "hidden" : ""
                        }`}
                      >
                        <span
                          className="text-gray-600 dark:text-gray-300 text-lg font-semibold"
                          aria-hidden="true"
                        >
                          {(user.name || user.email)[0].toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 dark:text-white truncate">
                          {user.name || user.email}
                        </p>
                        {user.name && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                            {user.email}
                          </p>
                        )}
                        {user.account?.bio && (
                          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 line-clamp-2">
                            {user.account.bio}
                          </p>
                        )}
                        {user.account?.location && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            📍 {user.account.location}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="mt-4">
                      <button
                        onClick={() => handleSendFriendRequestClick(user)}
                        className="w-full px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-xs sm:text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        aria-label={`Send friend request to ${
                          user.name || user.email
                        }`}
                      >
                        Send Friend Request
                      </button>
                    </div>
                  </div>
                ))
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
