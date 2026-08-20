import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/Card";

const AuthLayout = ({ title, subtitle, contentClassName, children }) => (
  <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-center text-blue-600 text-3xl font-bold">
          {title}
        </CardTitle>
        {subtitle && (
          <p className="text-center text-gray-500 mt-2">{subtitle}</p>
        )}
      </CardHeader>
      <CardContent className={contentClassName}>{children}</CardContent>
    </Card>
  </div>
);

export default AuthLayout;
