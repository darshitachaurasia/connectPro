import React from 'react';
import { FaLeaf } from 'react-icons/fa';

function LearnVideoCreate() {
  return (
    <div className="flex flex-col items-center justify-center h-[70vh] text-center bg-app-page text-app-muted  p-8  ">
      <FaLeaf className="text-4xl mb-4 text-app-muted animate-bounce" />
      <h1 className="text-3xl font-bold mb-2">EcoVideos Coming Soon </h1>
      <p className="text-app-muted max-w-md">
        We’re working on exciting new content to help you learn about sustainability through interactive videos. Stay tuned and keep exploring!
      </p>
    </div>
  );
}

export default LearnVideoCreate;
