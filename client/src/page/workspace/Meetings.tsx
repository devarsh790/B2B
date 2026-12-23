import WorkspaceHeader from "@/components/workspace/common/workspace-header";
import { Separator } from "@/components/ui/separator";
import useWorkspaceId from "@/hooks/use-workspace-id";
import MeetingManagement from "@/page/super-admin/MeetingManagement";
import Invitations from "@/page/super-admin/Invitations";

export default function WorkspaceMeetings() {
  const workspaceId = useWorkspaceId();
  return (
    <div className="w-full h-auto pt-2 space-y-6">
      <WorkspaceHeader />
      <Separator />
      <MeetingManagement workspaceId={workspaceId} />
      <Separator />
      <Invitations />
    </div>
  );
}
