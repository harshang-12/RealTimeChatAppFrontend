import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  Compass,
  Loader2,
  MessageCircle,
  Search,
  User,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { userService } from "@/services/userService";
import { useDebounce } from "@/hooks/useDebounce";
import { cn, getMediaUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { UserProfileView } from "@/features/profile/UserProfileView";

const FILTER_TABS = [
  { id: "all", label: "All" },
  { id: "not_sent", label: "Suggestions" },
  { id: "request_received", label: "Incoming" },
  { id: "request_sent", label: "Pending" },
  { id: "friend", label: "Friends" },
];

const PAGE_SIZE = 12;

export function DiscoverPeoplePage() {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [counts, setCounts] = useState({
    all: 0,
    not_sent: 0,
    request_received: 0,
    request_sent: 0,
    friend: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    hasMore: false,
    total: 0,
  });

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [actingId, setActingId] = useState(null);
  const [viewingUser, setViewingUser] = useState(null);

  const fetchDiscover = useCallback(
    async ({ targetPage = 1, append = false } = {}) => {
      try {
        setError(null);
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
        }

        const data = await userService.discoverUsers({
          search: debouncedSearch,
          filter,
          page: targetPage,
          limit: PAGE_SIZE,
        });

        setUsers((prev) =>
          append ? [...prev, ...(data.users || [])] : data.users || []
        );
        if (data.counts) setCounts(data.counts);
        if (data.pagination) setPagination(data.pagination);
      } catch {
        setError("Failed to load people directory.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [debouncedSearch, filter]
  );

  useEffect(() => {
    fetchDiscover({ targetPage: 1, append: false });
  }, [fetchDiscover]);

  const handleAction = async (personId, action) => {
    setActingId(personId);
    try {
      if (action === "send") {
        await userService.sendFriendRequest(personId);
        toast.success("Friend request sent!");
      } else if (action === "cancel") {
        await userService.cancelFriendRequest(personId);
        toast.info("Friend request cancelled");
      } else if (action === "accept") {
        await userService.acceptFriendRequest(personId);
        toast.success("Friend request accepted!");
      } else if (action === "decline") {
        await userService.declineFriendRequest(personId);
        toast.info("Friend request declined");
      } else if (action === "unfriend") {
        await userService.removeFriend(personId);
        toast.info("Removed from friends");
      }

      await fetchDiscover({ targetPage: 1, append: false });
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed");
    } finally {
      setActingId(null);
    }
  };

  if (viewingUser) {
    return (
      <div className="p-4 sm:p-8">
        <UserProfileView
          userId={viewingUser._id}
          initialUser={viewingUser}
          backLabel="Back to Discover"
          onBack={() => setViewingUser(null)}
          onOpenChat={(friendId) =>
            navigate("/app/chat", { state: { friendId } })
          }
          onRelationChange={() =>
            fetchDiscover({ targetPage: 1, append: false })
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Discover People
          </h1>
          <p className="text-sm text-muted-foreground">
            Search in real time, inspect profiles, manage requests, and jump into chats
          </p>
        </div>
        {!loading && (
          <Badge variant="secondary">{pagination.total} people found</Badge>
        )}
      </div>

      {/* Search + Dynamic Filter Tabs */}
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, @username, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-8"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border bg-card p-1">
          {FILTER_TABS.map((tab) => {
            const tabCount = counts[tab.id] ?? 0;
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] leading-none",
                    active
                      ? "bg-white/20 text-white"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {tabCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={Compass}
          title="Unable to load directory"
          description={error}
          action={
            <Button
              size="sm"
              onClick={() => fetchDiscover({ targetPage: 1, append: false })}
            >
              Try again
            </Button>
          }
        />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No matching users"
          description="Try adjusting your search query or switching to another filter tab."
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {users.map((person) => {
              const isBusy = actingId === person._id;
              const relation = person.relationStatus || person.status;

              return (
                <div
                  key={person._id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => setViewingUser(person)}
                    className="flex items-start gap-3 text-left focus:outline-none group"
                  >
                    <UserAvatar
                      src={getMediaUrl(person.avatar)}
                      name={person.name || person.username}
                      status={person.userStatus || "offline"}
                      size="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                          {person.name || person.username}
                        </p>
                        {relation === "friend" && (
                          <Badge variant="success" className="px-2 py-0 text-[10px]">
                            Friend
                          </Badge>
                        )}
                        {relation === "request_received" && (
                          <Badge variant="default" className="px-2 py-0 text-[10px]">
                            Wants to connect
                          </Badge>
                        )}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        @{person.username} • {person.email}
                      </p>
                      {person.bio && (
                        <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                          {person.bio}
                        </p>
                      )}
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => setViewingUser(person)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <User className="h-3.5 w-3.5" />
                      View Profile
                    </Button>

                    <div className="flex flex-wrap items-center gap-2">
                      {relation === "not_sent" && (
                        <Button
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleAction(person._id, "send")}
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <UserPlus className="h-3.5 w-3.5" />
                          )}
                          Add Friend
                        </Button>
                      )}

                      {relation === "request_sent" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => handleAction(person._id, "cancel")}
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <X className="h-3.5 w-3.5" />
                          )}
                          Cancel Request
                        </Button>
                      )}

                      {relation === "request_received" && (
                        <>
                          <Button
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleAction(person._id, "accept")}
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => handleAction(person._id, "decline")}
                          >
                            <X className="h-3.5 w-3.5" />
                            Decline
                          </Button>
                        </>
                      )}

                      {relation === "friend" && (
                        <>
                          <Button
                            size="sm"
                            onClick={() =>
                              navigate("/app/chat", {
                                state: { friendId: person._id },
                              })
                            }
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Message
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => handleAction(person._id, "unfriend")}
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <UserMinus className="h-3.5 w-3.5" />
                            )}
                            Unfriend
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {pagination.hasMore && (
            <div className="mt-6 flex justify-center">
              <Button
                variant="outline"
                disabled={loadingMore}
                onClick={() =>
                  fetchDiscover({
                    targetPage: (pagination.page || 1) + 1,
                    append: true,
                  })
                }
              >
                {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                {loadingMore ? "Loading more..." : "Load more people"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
