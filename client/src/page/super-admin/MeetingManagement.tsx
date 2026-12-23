import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  List,
  Loader,
  Plus,
  Trash2,
  Users,
  Video,
  XCircle,
} from "lucide-react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  cancelMeetingFn,
  createMeetingFn,
  deleteMeetingFn,
  getGooglePublicStatusFn,
  getMeetingsFn,
  MeetingItem,
  updateMeetingFn,
} from "@/lib/super-admin-api";
import { toast } from "@/hooks/use-toast";

const MeetingManagement = ({ workspaceId }: { workspaceId?: string }) => {
  const queryClient = useQueryClient();
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [timeframe, setTimeframe] = useState<string>("ALL");
  const [calendarMonth, setCalendarMonth] = useState<Date>(new Date());

  const [formOpen, setFormOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<MeetingItem | null>(
    null
  );
  const [detailMeeting, setDetailMeeting] = useState<MeetingItem | null>(null);

  const [formState, setFormState] = useState({
    title: "",
    description: "",
    date: new Date().toISOString().slice(0, 10),
    startTime: "10:00",
    endTime: "11:00",
    timezone: "UTC",
    participantEmailsText: "",
  });

  const { data: googleStatus } = useQuery({
    queryKey: ["googlePublicStatus"],
    queryFn: getGooglePublicStatusFn,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["meetingsList", timeframe, workspaceId],
    queryFn: () =>
      getMeetingsFn({
        timeframe: timeframe === "ALL" ? undefined : timeframe,
        workspaceId,
      }),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["meetingsList"] });
    queryClient.invalidateQueries({ queryKey: ["invitationsList"] });
    queryClient.invalidateQueries({ queryKey: ["superAdminOverview"] });
  };

  const createMutation = useMutation({
    mutationFn: createMeetingFn,
    onSuccess: (res) => {
      invalidate();
      setFormOpen(false);
      toast({ title: "Success", description: res.message, variant: "success" });
    },
    onError: (err) => {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateMeetingFn,
    onSuccess: (res) => {
      invalidate();
      setFormOpen(false);
      setEditingMeeting(null);
      toast({ title: "Updated", description: res.message, variant: "success" });
    },
    onError: (err) => {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: cancelMeetingFn,
    onSuccess: (res) => {
      invalidate();
      setDetailMeeting(null);
      toast({
        title: "Cancelled",
        description: res.message,
        variant: "success",
      });
    },
    onError: (err) => {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMeetingFn,
    onSuccess: (res) => {
      invalidate();
      setDetailMeeting(null);
      toast({ title: "Deleted", description: res.message, variant: "success" });
    },
    onError: (err) => {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const openCreate = () => {
    setEditingMeeting(null);
    setFormState({
      title: "",
      description: "",
      date: new Date().toISOString().slice(0, 10),
      startTime: "10:00",
      endTime: "11:00",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      participantEmailsText: "",
    });
    setFormOpen(true);
  };

  const openEdit = (m: MeetingItem) => {
    setEditingMeeting(m);
    setFormState({
      title: m.title,
      description: m.description || "",
      date: m.date,
      startTime: m.startTime,
      endTime: m.endTime,
      timezone: m.timezone || "UTC",
      participantEmailsText: m.participants.map((p) => p.email).join(", "),
    });
    setDetailMeeting(null);
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const participantEmails = formState.participantEmailsText
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingMeeting) {
      updateMutation.mutate({
        id: editingMeeting._id,
        data: {
          title: formState.title,
          description: formState.description,
          date: formState.date,
          startTime: formState.startTime,
          endTime: formState.endTime,
          timezone: formState.timezone,
          participantEmails,
        },
      });
    } else {
      createMutation.mutate({
        title: formState.title,
        description: formState.description,
        date: formState.date,
        startTime: formState.startTime,
        endTime: formState.endTime,
        timezone: formState.timezone,
        workspaceId: workspaceId || null,
        participantEmails,
      });
    }
  };

  const meetings = useMemo(() => data?.meetings || [], [data?.meetings]);

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(calendarMonth));
    const end = endOfWeek(endOfMonth(calendarMonth));
    return eachDayOfInterval({ start, end });
  }, [calendarMonth]);

  const meetingsByDate = useMemo(() => {
    const map = new Map<string, MeetingItem[]>();
    for (const m of meetings) {
      const list = map.get(m.date) || [];
      list.push(m);
      map.set(m.date, list);
    }
    return map;
  }, [meetings]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Meeting Management
          </h2>
          <p className="text-sm text-muted-foreground">
            Schedule, edit, cancel, and track meetings across Calendar and List
            views.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border bg-background p-0.5">
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("list")}
            >
              <List className="h-4 w-4 mr-1.5" />
              List
            </Button>
            <Button
              variant={viewMode === "calendar" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("calendar")}
            >
              <CalendarIcon className="h-4 w-4 mr-1.5" />
              Calendar
            </Button>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" />
            New Meeting
          </Button>
        </div>
      </div>

      {/* Mode Banner */}
      {!googleStatus?.isEnabled ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 flex items-center gap-3 text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            <strong>Internal Meeting Mode:</strong> Google integration is
            disabled. Meetings and invitations are saved internally without
            generating Google Meet links.
          </span>
        </div>
      ) : (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 flex items-center gap-3 text-sm text-emerald-900">
          <Video className="h-4 w-4 shrink-0" />
          <span>
            <strong>Google Integration Enabled:</strong> Meetings created by
            users with a connected Google account automatically sync to Google
            Calendar with a Google Meet link.
          </span>
        </div>
      )}

      {/* Timeframe Tabs */}
      <Tabs value={timeframe} onValueChange={setTimeframe}>
        <TabsList>
          <TabsTrigger value="ALL">All Meetings</TabsTrigger>
          <TabsTrigger value="UPCOMING">Upcoming</TabsTrigger>
          <TabsTrigger value="PAST">Past</TabsTrigger>
          <TabsTrigger value="CANCELLED">Cancelled</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : viewMode === "list" ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Meetings ({meetings.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {meetings.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No meetings found for this filter.
              </p>
            ) : (
              <div className="divide-y">
                {meetings.map((m) => (
                  <div
                    key={m._id}
                    className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{m.title}</span>
                        <Badge
                          variant={
                            m.status === "CANCELLED"
                              ? "destructive"
                              : m.status === "COMPLETED"
                                ? "secondary"
                                : "default"
                          }
                        >
                          {m.status}
                        </Badge>
                        <Badge variant="outline">
                          {m.mode === "GOOGLE" ? "Google Meet" : "Internal"}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <CalendarIcon className="h-3.5 w-3.5" />
                          {m.date}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {m.startTime} - {m.endTime} ({m.timezone})
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {m.participants.length} participant(s)
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {m.meetingLink && m.status !== "CANCELLED" && (
                        <Button variant="outline" size="sm" asChild>
                          <a
                            href={m.meetingLink}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                            Join Meet
                          </a>
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDetailMeeting(m)}
                      >
                        Details
                      </Button>
                      {m.status !== "CANCELLED" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEdit(m)}
                        >
                          Edit
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">
              {format(calendarMonth, "MMMM yyyy")}
            </CardTitle>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCalendarMonth(subMonths(calendarMonth, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCalendarMonth(new Date())}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-px bg-border rounded-lg overflow-hidden border">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div
                  key={d}
                  className="bg-muted px-2 py-2 text-xs font-medium text-center text-muted-foreground"
                >
                  {d}
                </div>
              ))}
              {calendarDays.map((day) => {
                const dateStr = format(day, "yyyy-MM-dd");
                const dayMeetings = meetingsByDate.get(dateStr) || [];
                const inMonth = isSameMonth(day, calendarMonth);
                return (
                  <div
                    key={dateStr}
                    className={`min-h-24 bg-background p-1.5 ${
                      !inMonth ? "opacity-45" : ""
                    }`}
                  >
                    <div className="text-xs font-medium mb-1">
                      {format(day, "d")}
                    </div>
                    <div className="space-y-1">
                      {dayMeetings.map((m) => (
                        <button
                          key={m._id}
                          type="button"
                          onClick={() => setDetailMeeting(m)}
                          className={`w-full text-left truncate rounded px-1.5 py-0.5 text-[11px] font-medium ${
                            m.status === "CANCELLED"
                              ? "bg-red-100 text-red-700 line-through"
                              : "bg-primary/10 text-primary hover:bg-primary/20"
                          }`}
                        >
                          {m.startTime} {m.title}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create / Edit Meeting Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingMeeting ? "Edit Meeting" : "Schedule New Meeting"}
            </DialogTitle>
            <DialogDescription>
              {googleStatus?.isEnabled
                ? "Creates an event and syncs with Google Calendar if your Google account is connected."
                : "Creates an internal meeting and sends internal invitations."}
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-1.5">
              <Label>Meeting Title</Label>
              <Input
                required
                value={formState.title}
                onChange={(e) =>
                  setFormState({ ...formState, title: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                rows={3}
                value={formState.description}
                onChange={(e) =>
                  setFormState({ ...formState, description: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input
                  type="date"
                  required
                  value={formState.date}
                  onChange={(e) =>
                    setFormState({ ...formState, date: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Timezone</Label>
                <Input
                  required
                  value={formState.timezone}
                  onChange={(e) =>
                    setFormState({ ...formState, timezone: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Start Time</Label>
                <Input
                  type="time"
                  required
                  value={formState.startTime}
                  onChange={(e) =>
                    setFormState({ ...formState, startTime: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>End Time</Label>
                <Input
                  type="time"
                  required
                  value={formState.endTime}
                  onChange={(e) =>
                    setFormState({ ...formState, endTime: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Participant Emails (comma-separated)</Label>
              <Input
                placeholder="alice@company.com, bob@company.com"
                value={formState.participantEmailsText}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    participantEmailsText: e.target.value,
                  })
                }
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {editingMeeting ? "Save Changes" : "Create Meeting"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Meeting Details Modal */}
      <Dialog
        open={Boolean(detailMeeting)}
        onOpenChange={() => setDetailMeeting(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{detailMeeting?.title}</DialogTitle>
            <DialogDescription>
              Organized by {detailMeeting?.organizer?.name} (
              {detailMeeting?.organizer?.email})
            </DialogDescription>
          </DialogHeader>
          {detailMeeting && (
            <div className="space-y-4 text-sm">
              <div className="flex flex-wrap gap-2">
                <Badge>{detailMeeting.status}</Badge>
                <Badge variant="outline">
                  {detailMeeting.mode === "GOOGLE"
                    ? "Google Calendar Synced"
                    : "Internal Meeting"}
                </Badge>
              </div>
              {detailMeeting.description && (
                <p className="text-muted-foreground">
                  {detailMeeting.description}
                </p>
              )}
              <div className="rounded-md border p-3 space-y-1 text-xs">
                <div>
                  <strong>Date:</strong> {detailMeeting.date}
                </div>
                <div>
                  <strong>Time:</strong> {detailMeeting.startTime} -{" "}
                  {detailMeeting.endTime} ({detailMeeting.timezone})
                </div>
                <div>
                  <strong>Meeting Link:</strong>{" "}
                  {detailMeeting.meetingLink ? (
                    <a
                      href={detailMeeting.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary underline"
                    >
                      {detailMeeting.meetingLink}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">
                      Not generated (Internal mode)
                    </span>
                  )}
                </div>
                {detailMeeting.googleSyncError && (
                  <div className="text-amber-700">
                    <strong>Sync note:</strong> {detailMeeting.googleSyncError}
                  </div>
                )}
              </div>

              <div>
                <div className="font-medium mb-2">
                  Participants ({detailMeeting.participants.length})
                </div>
                {detailMeeting.participants.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No participants added.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {detailMeeting.participants.map((p) => (
                      <div
                        key={p.email}
                        className="flex items-center justify-between text-xs border rounded px-2.5 py-1.5"
                      >
                        <span>{p.email}</span>
                        <Badge variant="outline">{p.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <DialogFooter className="gap-2 sm:justify-between">
                <div className="flex gap-2">
                  {detailMeeting.status !== "CANCELLED" && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={cancelMutation.isPending}
                      onClick={() => cancelMutation.mutate(detailMeeting._id)}
                    >
                      <XCircle className="h-4 w-4 mr-1.5" />
                      Cancel Meeting
                    </Button>
                  )}
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(detailMeeting._id)}
                  >
                    <Trash2 className="h-4 w-4 mr-1.5" />
                    Delete
                  </Button>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openEdit(detailMeeting)}
                >
                  Edit
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MeetingManagement;
