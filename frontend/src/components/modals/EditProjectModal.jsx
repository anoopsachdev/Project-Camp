import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Label } from "../ui/Label";
import { Modal } from "../ui/Modal";
import { Textarea } from "../ui/Textarea";
import api from "../../api/axios";
import { toast } from "sonner";
import { getErrorMessage } from "../../lib/error";

const EditProjectModal = ({ isOpen, onClose, project }) => {
  const [name, setName] = useState(project?.name || "");
  const [description, setDescription] = useState(project?.description || "");
  const queryClient = useQueryClient();

  React.useEffect(() => {
    if (project) {
      setName(project.name);
      setDescription(project.description || "");
    }
  }, [project]);

  const updateMutation = useMutation({
    mutationFn: (data) => api.put(`/projects/${project._id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["project", project._id]);
      queryClient.invalidateQueries(["projects"]);
      toast.success("Project updated successfully");
      onClose();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to update project"));
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate({ name, description });
  };

  if (!isOpen || !project) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Project">
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Project Name</Label>
          <Input
            id="name"
            type="text"
            placeholder="Project name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            className="min-h-[100px]"
            placeholder="Project description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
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

export default EditProjectModal;
