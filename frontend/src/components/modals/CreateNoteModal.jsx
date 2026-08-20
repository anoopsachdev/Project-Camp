import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import api from "../../api/axios";
import { Button } from "../ui/Button";
import { Label } from "../ui/Label";
import { Modal } from "../ui/Modal";
import { Textarea } from "../ui/Textarea";
import { toast } from "sonner";
import { getErrorMessage } from "../../lib/error";

const CreateNoteModal = ({ isOpen, onClose }) => {
  const { projectId } = useParams();
  const [content, setContent] = useState("");
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (data) => api.post(`/notes/${projectId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["notes", projectId]);
      setContent("");
      toast.success("Note added successfully");
      onClose();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to add note"));
    },
  });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate({ content });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Note">
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div>
          <Label htmlFor="content">Content</Label>
          <Textarea
            id="content"
            className="min-h-[80px]"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            placeholder="Write your note here..."
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={createMutation.isPending}>
            Add Note
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateNoteModal;
