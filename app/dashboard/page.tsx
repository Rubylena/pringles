"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";

interface Account {
  id: string;
  bio: string | null;
  location: string | null;
  website: string | null;
  avatar: string | null;
  user: {
    id: string;
    email: string;
    name: string | null;
  };
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }

    if (status === "authenticated") {
      fetchAccount();
    }
  }, [status, router]);

  const fetchAccount = async () => {
    try {
      const response = await fetch("/api/accounts");
      if (response.ok) {
        const data = await response.json();
        setAccount(data);
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to load account");
      }
    } catch (error) {
      console.error("Error fetching account:", error);
      toast.error("Failed to load account");
    } finally {
      setLoading(false);
    }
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
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-6">
              Dashboard
            </h1>

            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4">
                  Welcome, {account?.user.name || session.user.email}!
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  This is your dashboard. You can manage your account and
                  relationships from here.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mt-8">
                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 sm:p-6 rounded-lg">
                  <h3 className="text-base sm:text-lg font-semibold text-blue-900 dark:text-blue-200 mb-2">
                    Profile
                  </h3>
                  <p className="text-blue-700 dark:text-blue-300 text-xs sm:text-sm mb-4">
                    Manage your account information
                  </p>
                  <Link
                    href="/profile"
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium text-sm"
                  >
                    View Profile →
                  </Link>
                </div>

                <div className="bg-green-50 dark:bg-green-900/20 p-4 sm:p-6 rounded-lg">
                  <h3 className="text-base sm:text-lg font-semibold text-green-900 dark:text-green-200 mb-2">
                    Friends
                  </h3>
                  <p className="text-green-700 dark:text-green-300 text-xs sm:text-sm mb-4">
                    Connect with other users
                  </p>
                  <Link
                    href="/friends"
                    className="text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300 font-medium text-sm"
                  >
                    View Friends →
                  </Link>
                </div>

                <div className="bg-orange-50 dark:bg-orange-900/20 p-4 sm:p-6 rounded-lg">
                  <h3 className="text-base sm:text-lg font-semibold text-orange-900 dark:text-orange-200 mb-2">
                    Users
                  </h3>
                  <p className="text-orange-700 dark:text-orange-300 text-xs sm:text-sm mb-4">
                    Browse all users
                  </p>
                  <Link
                    href="/users"
                    className="text-orange-600 dark:text-orange-400 hover:text-orange-800 dark:hover:text-orange-300 font-medium text-sm"
                  >
                    View Users →
                  </Link>
                </div>

                <div className="bg-purple-50 dark:bg-purple-900/20 p-4 sm:p-6 rounded-lg">
                  <h3 className="text-base sm:text-lg font-semibold text-purple-900 dark:text-purple-200 mb-2">
                    Account Info
                  </h3>
                  <p className="text-purple-700 dark:text-purple-300 text-xs sm:text-sm break-words">
                    Email: {session.user.email}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
