import React from "react";
import { cn } from "./Button";

const Select = React.forwardRef(({ className, error, ...props }, ref) => {
  return (
    <div className="w-full">
      <select
        className={cn(
          "w-full h-10 px-3 py-2 bg-white border border-gray-300 rounded-md text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500",
          error && "border-red-500 focus:ring-red-400",
          className,
        )}
        ref={ref}
        {...props}
      />
      {error && <span className="text-xs text-red-500 mt-1">{error}</span>}
    </div>
  );
});

Select.displayName = "Select";

export { Select };
