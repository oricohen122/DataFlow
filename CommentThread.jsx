
import React, { useState, useEffect, useCallback } from 'react';
import { Comment } from '@/api/entities';
import { User } from '@/api/entities';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { MessageSquare, Send, Reply, MoreHorizontal } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { format, formatDistanceToNow } from 'date-fns';

const CommentItem = ({ comment, onReply, onDelete, currentUser, level = 0 }) => {
  const [showReplyBox, setShowReplyBox] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);

  const handleReply = async () => {
    if (!replyText.trim()) return;
    
    setReplying(true);
    try {
      await onReply(comment.id, replyText.trim());
      setReplyText('');
      setShowReplyBox(false);
    } catch (error) {
      console.error('Failed to reply:', error);
    } finally {
      setReplying(false);
    }
  };

  const isOwnComment = currentUser && comment.created_by === currentUser.email;
  const initials = comment.created_by?.split('@')[0]?.slice(0, 2)?.toUpperCase() || 'U';

  return (
    <div className={`${level > 0 ? 'ml-8 border-l border-slate-200 pl-4' : ''}`}>
      <div className="flex gap-3 group">
        <Avatar className="w-8 h-8 flex-shrink-0">
          <AvatarFallback className="text-xs bg-slate-100 text-slate-600">
            {initials}
          </AvatarFallback>
        </Avatar>
        
        <div className="flex-1 min-w-0">
          <div className="bg-slate-50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1">
              <div className="text-sm font-medium text-slate-900">
                {comment.created_by?.split('@')[0] || 'Unknown User'}
              </div>
              <div className="flex items-center gap-1">
                <span className="text-xs text-slate-500">
                  {formatDistanceToNow(new Date(comment.created_date), { addSuffix: true })}
                </span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="w-6 h-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <MoreHorizontal className="w-3 h-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {isOwnComment && (
                      <DropdownMenuItem 
                        onClick={() => onDelete(comment.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        Delete
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            <p className="text-sm text-slate-700 whitespace-pre-wrap">
              {comment.content}
            </p>
          </div>
          
          <div className="flex items-center gap-2 mt-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setShowReplyBox(!showReplyBox)}
              className="text-slate-500 hover:text-slate-700 px-0 h-auto"
            >
              <Reply className="w-3 h-3 mr-1" />
              Reply
            </Button>
          </div>
          
          {showReplyBox && (
            <div className="mt-3 space-y-2">
              <Textarea
                placeholder="Write a reply..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="text-sm"
                rows={3}
              />
              <div className="flex justify-end gap-2">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => {
                    setShowReplyBox(false);
                    setReplyText('');
                  }}
                >
                  Cancel
                </Button>
                <Button 
                  size="sm" 
                  onClick={handleReply}
                  disabled={!replyText.trim() || replying}
                >
                  {replying ? 'Replying...' : 'Reply'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {comment.replies && comment.replies.map(reply => (
        <div key={reply.id} className="mt-3">
          <CommentItem
            comment={reply}
            onReply={onReply}
            onDelete={onDelete}
            currentUser={currentUser}
            level={level + 1}
          />
        </div>
      ))}
    </div>
  );
};

export default function CommentThread({ targetType, targetId, className = '' }) {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const loadComments = useCallback(async () => {
    try {
      const allComments = await Comment.filter({ 
        target_type: targetType, 
        target_id: targetId 
      }, '-created_date');
      
      // Organize comments into threads
      const commentMap = new Map();
      const rootComments = [];
      
      // First pass: create all comments
      allComments.forEach(comment => {
        commentMap.set(comment.id, { ...comment, replies: [] });
      });
      
      // Second pass: organize into threads
      allComments.forEach(comment => {
        if (comment.parent_comment_id) {
          const parent = commentMap.get(comment.parent_comment_id);
          if (parent) {
            parent.replies.push(commentMap.get(comment.id));
          }
        } else {
          rootComments.push(commentMap.get(comment.id));
        }
      });
      
      setComments(rootComments);
    } catch (error) {
      console.error('Failed to load comments:', error);
    }
    setLoading(false);
  }, [targetType, targetId]);

  useEffect(() => {
    loadComments();
    User.me().then(setCurrentUser).catch(() => {});
  }, [loadComments]);

  const handlePostComment = async () => {
    if (!newComment.trim()) return;
    
    setPosting(true);
    try {
      await Comment.create({
        content: newComment.trim(),
        target_type: targetType,
        target_id: targetId
      });
      
      setNewComment('');
      loadComments(); // Reload to get the new comment
    } catch (error) {
      console.error('Failed to post comment:', error);
      alert('Failed to post comment');
    } finally {
      setPosting(false);
    }
  };

  const handleReply = async (parentCommentId, content) => {
    await Comment.create({
      content,
      target_type: targetType,
      target_id: targetId,
      parent_comment_id: parentCommentId
    });
    
    loadComments(); // Reload to get the new reply
  };

  const handleDeleteComment = async (commentId) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;
    
    try {
      await Comment.delete(commentId);
      loadComments(); // Reload to reflect deletion
    } catch (error) {
      console.error('Failed to delete comment:', error);
      alert('Failed to delete comment');
    }
  };

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-4">
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-slate-200 rounded w-1/4"></div>
            <div className="space-y-2">
              <div className="h-3 bg-slate-200 rounded"></div>
              <div className="h-3 bg-slate-200 rounded w-5/6"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-slate-500" />
          <h3 className="font-medium text-slate-900">
            Discussion ({comments.length})
          </h3>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* New Comment Box */}
        <div className="space-y-2">
          <Textarea
            placeholder="Add a comment..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            rows={3}
          />
          <div className="flex justify-end">
            <Button 
              onClick={handlePostComment}
              disabled={!newComment.trim() || posting}
              size="sm"
            >
              <Send className="w-4 h-4 mr-2" />
              {posting ? 'Posting...' : 'Comment'}
            </Button>
          </div>
        </div>
        
        {/* Comments List */}
        {comments.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm text-slate-500">No comments yet. Start the discussion!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {comments.map(comment => (
              <CommentItem
                key={comment.id}
                comment={comment}
                onReply={handleReply}
                onDelete={handleDeleteComment}
                currentUser={currentUser}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
