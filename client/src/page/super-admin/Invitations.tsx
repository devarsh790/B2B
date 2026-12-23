import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, Check, Loader, Mail, Send, X } from "lucide-react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getInvitationsFn,
  getMeetingsFn,
  respondToInvitationFn,
  sendInvitationReminderFn,
  sendMeetingInvitationsFn,
} from "@/lib/super-admin-api";
import { toast } from "@/hooks/use-toast";

const Invitations = () => {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sendOpen, setSendOpen] = useState(false);
  const [selectedMeetingId, setSelectedMeetingId] = useState("");
  const [emailsText, setEmailsText] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["invitationsList", statusFilter],
    queryFn: () => getInvitationsFn({ status: statusFilter }),
  });

  const { data: meetingsData } = useQuery({
    queryKey: ["meetingsList", "ALL"],
    queryFn: () => getMeetingsFn(),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["invitationsList"] });
    queryClient.invalidateQueries({ queryKey: ["meetingsList"] });
    queryClient.invalidateQueries({ queryKey: ["superAdminOverview"] });
  };

  const sendMutation = useMutation({
    mutationFn: sendMeetingInvitationsFn,
    onSuccess: (res) => {
      invalidate();
      setSendOpen(false);
      setEmailsText("");
      toast({ title: "Sent", description: res.message, variant: "success" });
    },
    onError: (err) => {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const remindMutation = useMutation({
    mutationFn: sendInvitationReminderFn,
    onSuccess: (res) => {
      invalidate();
      toast({
        title: "Reminder Sent",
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

  const respondMutation = useMutation({
    mutationFn: respondToInvitationFn,
    onSuccess: (res) => {
      invalidate();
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

  const invitations = data?.invitations || [];
  const meetings = (meetingsData?.meetings || []).filter(
    (m) => m.status !== "CANCELLED"
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Invitation Management
          </h2>
          <p className="text-sm text-muted-foreground">
            Send meeting invitations, trigger reminders, accept/reject responses,
            and review full invitation history.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="ACCEPTED">Accepted</SelectItem>
              <SelectItem value="REJECTED">Rejected</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => setSendOpen(true)}>
            <Send className="h-4 w-4 mr-2" />
            Invite Participants
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Invitation History ({invitations.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : invitations.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No invitations found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-3 px-2 font-medium">Recipient</th>
                    <th className="py-3 px-2 font-medium">Meeting Name</th>
                    <th className="py-3 px-2 font-medium">Invitation Date</th>
                    <th className="py-3 px-2 font-medium">Reminders</th>
                    <th className="py-3 px-2 font-medium">Current Status</th>
                    <th className="py-3 px-2 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {invitations.map((inv) => (
                    <tr key={inv._id} className="hover:bg-muted/40">
                      <td className="py-3 px-2">
                        <div className="font-medium">
                          {inv.recipientUserId?.name || inv.recipientEmail}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {inv.recipientEmail}
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-medium">
                          {inv.meetingId?.title || "Deleted Meeting"}
                        </div>
                        {inv.meetingId && (
                          <div className="text-xs text-muted-foreground">
                            {inv.meetingId.date} {inv.meetingId.startTime}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-2 text-muted-foreground whitespace-nowrap">
                        {format(new Date(inv.sentAt), "MMM d, yyyy HH:mm")}
                      </td>
                      <td className="py-3 px-2 text-muted-foreground">
                        {inv.reminderCount}
                      </td>
                      <td className="py-3 px-2">
                        <Badge
                          className={
                            inv.status === "ACCEPTED"
                              ? "bg-emerald-100 text-emerald-800"
                              : inv.status === "REJECTED" ||
                                  inv.status === "CANCELLED"
                                ? "bg-red-100 text-red-800"
                                : "bg-amber-100 text-amber-800"
                          }
                        >
                          {inv.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-2 text-right">
                        {inv.status === "PENDING" && (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={remindMutation.isPending}
                              onClick={() => remindMutation.mutate(inv._id)}
                              title="Send Reminder"
                            >
                              <BellRing className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={respondMutation.isPending}
                              onClick={() =>
                                respondMutation.mutate({
                                  invitationId: inv._id,
                                  status: "ACCEPTED",
                                })
                              }
                              title="Accept"
                            >
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={respondMutation.isPending}
                              onClick={() =>
                                respondMutation.mutate({
                                  invitationId: inv._id,
                                  status: "REJECTED",
                                })
                              }
                              title="Reject"
                            >
                              <X className="h-3.5 w-3.5 text-red-600" />
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Send Invitations Modal */}
      <Dialog open={sendOpen} onOpenChange={setSendOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Meeting Invitations</DialogTitle>
            <DialogDescription>
              Select a scheduled meeting and enter one or more recipient emails.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const emails = emailsText
                .split(/[\s,;]+/)
                .map((s) => s.trim())
                .filter(Boolean);
              if (!selectedMeetingId || emails.length === 0) return;
              sendMutation.mutate({ meetingId: selectedMeetingId, emails });
            }}
          >
            <div className="space-y-1.5">
              <Label>Meeting</Label>
              <Select
                value={selectedMeetingId}
                onValueChange={setSelectedMeetingId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a meeting..." />
                </SelectTrigger>
                <SelectContent>
                  {meetings.map((m) => (
                    <SelectItem key={m._id} value={m._id}>
                      {m.title} ({m.date} {m.startTime})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Recipient Emails (comma-separated)</Label>
              <Input
                required
                placeholder="user1@company.com, user2@company.com"
                value={emailsText}
                onChange={(e) => setEmailsText(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSendOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!selectedMeetingId || sendMutation.isPending}
              >
                {sendMutation.isPending ? "Sending..." : "Send Invitations"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Invitations;
