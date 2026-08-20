import React, { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "../ui/Button";
import { Label } from "../ui/Label";
import { Modal } from "../ui/Modal";
import { Textarea } from "../ui/Textarea";
import api from "../../api/axios";
import { toast } from "sonner";
import { getErrorMessage } from "../../lib/error";

const EditNoteModal = ({ isOpen, onClose, note, projectId }) => {
  const [content, setContent] = useState("");
  const queryClient = useQueryClient();

  useEffect(() => {
    if (note) {
      setContent(note.content || "");
    }
  }, [note]);

  const updateMutation = useMutation({
    mutationFn: (data) => api.put(`/notes/${projectId}/n/${note._id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["notes", projectId]);
      toast.success("Note updated successfully");
      onClose();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to update note"));
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate({ content });
  };

  if (!isOpen || !note) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Note">
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="content">Content</Label>
          <Textarea
            id="content"
            className="min-h-[150px]"
            placeholder="Note content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
          />
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={updateMutation.isPending}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EditNoteModal;
