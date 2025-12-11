import React, { useCallback, useRef } from 'react';
import { Upload, Image as ImageIcon, X } from 'lucide-react';

interface ImageUploaderProps {
  selectedFile: File | null;
  previewUrl: string | null;
  onFileSelect: (file: File) => void;
  onClear: () => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  selectedFile,
  previewUrl,
  onFileSelect,
  onClear
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        onFileSelect(e.dataTransfer.files[0]);
      }
    },
    [onFileSelect]
  );

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleClick = () => {
    if (!selectedFile) {
        fileInputRef.current?.click();
    }
  };

  return (
    <div className="w-full relative group">
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => e.target.files && e.target.files[0] && onFileSelect(e.target.files[0])}
        accept="image/png, image/jpeg, image/webp, image/heic"
        className="hidden"
      />
      
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={handleClick}
        className={`
          relative w-full aspect-[4/5] md:aspect-square rounded-2xl border-2 border-dashed transition-all duration-300 overflow-hidden cursor-pointer
          ${previewUrl ? 'border-transparent' : 'border-gray-700 hover:border-indigo-500 hover:bg-gray-900'}
        `}
      >
        {previewUrl ? (
          <>
            <img 
              src={previewUrl} 
              alt="Upload preview" 
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <p className="text-white font-medium">更换图片</p>
            </div>
            <button 
                onClick={(e) => { e.stopPropagation(); onClear(); }}
                className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black/80 rounded-full text-white backdrop-blur-sm transition-colors"
            >
                <X size={18} />
            </button>
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500">
            <div className="p-4 rounded-full bg-gray-900 mb-4 group-hover:scale-110 transition-transform duration-300">
                <Upload size={32} className="text-indigo-500" />
            </div>
            <p className="text-sm font-medium text-gray-300">点击或拖拽上传图片</p>
            <p className="text-xs text-gray-600 mt-2">支持 JPG, PNG, HEIC</p>
          </div>
        )}
      </div>
    </div>
  );
};