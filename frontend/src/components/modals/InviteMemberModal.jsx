import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Label } from "../ui/Label";
import { Modal } from "../ui/Modal";
import { Select } from "../ui/Select";
import api from "../../api/axios";
import { toast } from "sonner";
import { getErrorMessage } from "../../lib/error";

const InviteMemberModal = ({ isOpen, onClose, projectId }) => {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member"); // default role
  const queryClient = useQueryClient();

  const inviteMutation = useMutation({
    mutationFn: (data) => api.post(`/projects/${projectId}/members`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["projectMembers", projectId]);
      toast.success("Member invited successfully");
      onClose();
      setEmail("");
      setRole("member");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to invite member"));
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    inviteMutation.mutate({ email, role });
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Invite Team Member">
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email Address</Label>
          <Input
            id="email"
            type="email"
            placeholder="colleague@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="role">Role</Label>
          <Select
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="member">Member</option>
            <option value="project admin">Project Admin</option>
            <option value="admin">Admin</option>
          </Select>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={inviteMutation.isPending}>
            Invite
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default InviteMemberModal;
