
import React, { useState, useEffect, useCallback } from 'react';
import { Share } from '@/api/entities';
import { User } from '@/api/entities';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Copy, Mail, Link, Trash2, Eye, MessageSquare, Edit } from 'lucide-react';

export default function ShareDialog({ 
  open, 
  onOpenChange, 
  targetType, 
  targetId, 
  targetName 
}) {
  const [shares, setShares] = useState([]);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newPermission, setNewPermission] = useState('view');
  const [publicLink, setPublicLink] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadShares = useCallback(async () => {
    try {
      const shareList = await Share.filter({ 
        target_type: targetType, 
        target_id: targetId 
      });
      setShares(shareList);
      
      // Check if there's a public share
      const publicShare = shareList.find(s => s.share_link && !s.shared_with_email);
      setIsPublic(!!publicShare);
      if (publicShare) {
        setPublicLink(publicShare.share_link);
      }
    } catch (error) {
      console.error('Failed to load shares:', error);
    }
  }, [targetType, targetId]);

  useEffect(() => {
    if (open) {
      loadShares();
    }
  }, [open, loadShares]);

  const handleAddUser = async () => {
    if (!newUserEmail.trim()) return;
    
    setLoading(true);
    try {
      await Share.create({
        target_type: targetType,
        target_id: targetId,
        shared_with_email: newUserEmail.trim(),
        permission_level: newPermission
      });
      
      setNewUserEmail('');
      setNewPermission('view');
      loadShares();
    } catch (error) {
      console.error('Failed to share:', error);
      alert('Failed to share with user');
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePublic = async (enabled) => {
    try {
      if (enabled) {
        // Create public share
        const shareLink = `${window.location.origin}/shared/${targetType.toLowerCase()}/${targetId}`;
        await Share.create({
          target_type: targetType,
          target_id: targetId,
          share_link: shareLink,
          permission_level: 'view'
        });
        setPublicLink(shareLink);
      } else {
        // Remove public share
        const publicShare = shares.find(s => s.share_link && !s.shared_with_email);
        if (publicShare) {
          await Share.delete(publicShare.id);
        }
        setPublicLink('');
      }
      setIsPublic(enabled);
      loadShares();
    } catch (error) {
      console.error('Failed to toggle public sharing:', error);
    }
  };

  const handleRemoveShare = async (shareId) => {
    try {
      await Share.delete(shareId);
      loadShares();
    } catch (error) {
      console.error('Failed to remove share:', error);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    // You might want to show a toast notification here
  };

  const getPermissionIcon = (permission) => {
    switch (permission) {
      case 'view': return <Eye className="w-4 h-4 text-blue-500" />;
      case 'comment': return <MessageSquare className="w-4 h-4 text-green-500" />;
      case 'edit': return <Edit className="w-4 h-4 text-orange-500" />;
      default: return <Eye className="w-4 h-4 text-slate-500" />;
    }
  };

  const getPermissionColor = (permission) => {
    switch (permission) {
      case 'view': return 'bg-blue-100 text-blue-800';
      case 'comment': return 'bg-green-100 text-green-800';
      case 'edit': return 'bg-orange-100 text-orange-800';
      default: return 'bg-slate-100 text-slate-800';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link className="w-5 h-5" />
            Share "{targetName}"
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Public Link Section */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="font-medium">Public Link</h4>
                  <p className="text-sm text-slate-500">Anyone with this link can view</p>
                </div>
                <Switch
                  checked={isPublic}
                  onCheckedChange={handleTogglePublic}
                />
              </div>
              
              {isPublic && publicLink && (
                <div className="flex items-center gap-2 p-2 bg-slate-50 rounded border">
                  <Input
                    value={publicLink}
                    readOnly
                    className="bg-transparent border-0 text-sm"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(publicLink)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Add User Section */}
          <Card>
            <CardContent className="p-4">
              <h4 className="font-medium mb-3">Share with specific people</h4>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter email address..."
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="flex-1"
                />
                <Select value={newPermission} onValueChange={setNewPermission}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="view">View</SelectItem>
                    <SelectItem value="comment">Comment</SelectItem>
                    <SelectItem value="edit">Edit</SelectItem>
                  </SelectContent>
                </Select>
                <Button 
                  onClick={handleAddUser}
                  disabled={!newUserEmail.trim() || loading}
                >
                  <Mail className="w-4 h-4 mr-2" />
                  {loading ? 'Sharing...' : 'Share'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Current Shares */}
          {shares.filter(s => s.shared_with_email).length > 0 && (
            <Card>
              <CardContent className="p-4">
                <h4 className="font-medium mb-3">People with access</h4>
                <div className="space-y-2">
                  {shares.filter(s => s.shared_with_email).map(share => (
                    <div key={share.id} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center">
                          <span className="text-xs font-medium">
                            {share.shared_with_email.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <div className="text-sm font-medium">{share.shared_with_email}</div>
                          <div className="text-xs text-slate-500">
                            Shared {new Date(share.created_date).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant="outline" 
                          className={`${getPermissionColor(share.permission_level)} border`}
                        >
                          <span className="mr-1">{getPermissionIcon(share.permission_level)}</span>
                          {share.permission_level}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveShare(share.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
