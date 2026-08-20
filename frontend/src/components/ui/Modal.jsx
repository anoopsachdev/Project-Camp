import React from "react";
import { X } from "lucide-react";
import { cn } from "./Button";

const Modal = ({
  isOpen,
  onClose,
  title,
  maxWidth = "max-w-md",
  className,
  children,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div
        className={cn(
          "w-full bg-white rounded-lg shadow-xl animate-in fade-in zoom-in-95 duration-200",
          maxWidth,
          className,
        )}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export default Modal;
