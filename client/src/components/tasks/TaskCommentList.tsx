import { useEffect, useRef, useState } from "react";
import { Trash2, MessageSquare, Reply } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaskAttachmentList } from "@/components/tasks/TaskAttachmentList";
import { TaskCommentForm } from "@/components/tasks/TaskCommentForm";
import { Avatar } from "@/components/common/Avatar";
import type { TaskComment } from "@/types/comment.types";
import { formatDateTime } from "@/types/task.types";

// One message: the picture, the name, the text, the documents and the
// delete button. A main comment and a reply look the same, so they share
// this piece. The "Reply" button is only given to main comments.
function CommentMessage(props: {
  comment: TaskComment;
  onDelete: (comment: TaskComment) => void;
  isDeleting: boolean;
  onReply?: () => void;
}) {
  const comment = props.comment;

  // The organization account has no employee name and no picture
  // behind it, so it gets the grey circle with its "O".
  const authorName =
    comment.authorType === "organization"
      ? "Organization"
      : comment.author?.name || "Employee removed";
  const authorPhoto =
    comment.authorType === "organization" ? "" : comment.author?.photo || "";

  return (
    // data-comment-id lets the list find this message and scroll to it.
    <div className="flex gap-3" data-comment-id={comment._id}>
      {/* The picture of the person who wrote the message. */}
      <Avatar name={authorName} photo={authorPhoto} />

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{authorName}</span>
          <span className="text-xs text-muted-foreground">
            {formatDateTime(comment.createdAt)}
          </span>

          {comment.canDelete ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="ml-auto h-6 w-6 text-destructive"
              disabled={props.isDeleting}
              onClick={() => props.onDelete(comment)}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          ) : null}
        </div>

        {/* whitespace-pre-line keeps the lines the writer made,
            so a message written on three lines stays on three. */}
        {comment.message ? (
          <p className="text-sm whitespace-pre-line">{comment.message}</p>
        ) : null}

        {comment.attachments.length > 0 ? (
          <TaskAttachmentList
            attachments={comment.attachments}
            // The files of a message are part of that message, so
            // the only way to remove them is to delete the message.
            canDelete={() => false}
          />
        ) : null}

        {props.onReply ? (
          <div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 px-1 text-xs text-muted-foreground"
              onClick={props.onReply}
            >
              <Reply className="h-3 w-3" />
              Reply
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// The discussion of one task, oldest first, like a chat.
//
// There are only two levels: a main comment, and replies under it. A reply
// cannot be answered again, so only main comments have a Reply button.
// The server sends all messages in one flat list; replies carry the id of
// their main comment in parentComment, and we put them under it here.
export function TaskCommentList(props: {
  comments: TaskComment[];
  isLoading: boolean;
  onDelete: (comment: TaskComment) => void;
  isDeleting: boolean;
  taskId: string;
  // Only the giver and the receiver of the task can write a reply.
  canWrite: boolean;
}) {
  // The main comment that has its reply box open right now (one at a time).
  const [replyingToId, setReplyingToId] = useState<string | null>(null);

  // The comments have their own small scroll box. It always opens on the
  // newest message, otherwise that one would be hidden at the very bottom.
  const scrollBoxRef = useRef<HTMLUListElement>(null);

  // The server sends them oldest first, so the last one is the newest. It can
  // be a main comment or a reply under an older one.
  const newestComment = props.comments[props.comments.length - 1];
  const newestId = newestComment ? newestComment._id : "";

  // Runs when the dialog opens and again every time a newer message arrives.
  useEffect(() => {
    const box = scrollBoxRef.current;

    if (!box || newestId === "") {
      return;
    }

    const message = box.querySelector<HTMLElement>('[data-comment-id="' + newestId + '"]');

    if (!message) {
      return;
    }

    // Scroll only this box (not the whole dialog) until the bottom of the
    // newest message is visible.
    box.scrollTop = message.offsetTop + message.offsetHeight - box.clientHeight;
  }, [newestId]);

  if (props.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading comments...</p>;
  }

  if (props.comments.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1 rounded-md border border-dashed p-6 text-center">
        <MessageSquare className="h-5 w-5 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">No comment yet.</p>
        <p className="text-xs text-muted-foreground">
          Write the first message about this task below.
        </p>
      </div>
    );
  }

  // Step 1: the main comments are the ones that answer nobody.
  const mainComments = props.comments.filter(
    (comment) => !comment.parentComment
  );

  return (
    // "relative" makes offsetTop above count from the top of this box.
    <ul ref={scrollBoxRef} className="relative flex max-h-80 flex-col gap-4 overflow-y-auto pr-1">
      {mainComments.map((mainComment) => {
        // Step 2: the replies of this main comment, still oldest first.
        const replies = props.comments.filter(
          (comment) => comment.parentComment === mainComment._id
        );

        return (
          <li key={mainComment._id} className="flex flex-col gap-3">
            <CommentMessage
              comment={mainComment}
              onDelete={props.onDelete}
              isDeleting={props.isDeleting}
              onReply={
                props.canWrite
                  ? () => setReplyingToId(mainComment._id)
                  : undefined
              }
            />

            {replies.length > 0 || replyingToId === mainComment._id ? (
              <div className="ml-11 flex flex-col gap-3 border-l pl-3">
                {replies.map((reply) => (
                  <CommentMessage
                    key={reply._id}
                    comment={reply}
                    onDelete={props.onDelete}
                    isDeleting={props.isDeleting}
                  />
                ))}

                {replyingToId === mainComment._id ? (
                  <TaskCommentForm
                    taskId={props.taskId}
                    parentCommentId={mainComment._id}
                    onDone={() => setReplyingToId(null)}
                  />
                ) : null}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
