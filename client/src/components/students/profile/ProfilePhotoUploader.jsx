import { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { uploadProfilePhoto } from "../../../redux/studentProfile/profileThunk";
import defaultAvatar from "../../../assets/images/default-avatar.png";

const compressImageFile = (file, maxDimension = 512, quality = 0.82) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              reject(new Error("Could not process image."));
              return;
            }
            const compressedFile = new File([blob], "profile-photo.jpg", {
              type: "image/jpeg",
            });
            resolve(compressedFile);
          },
          "image/jpeg",
          quality
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Invalid image file. Please select a JPG, PNG, or WEBP photo."));
    };

    img.src = objectUrl;
  });

function ProfilePhotoUploader({ profile }) {
  const dispatch = useDispatch();
  const fileInputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const { loadingPhotoUpload } = useSelector((state) => state.studentProfile);

  const handleChooseFile = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event) => {
    const rawFile = event.target.files?.[0];
    // Reset input so user can re-select the same file if needed
    event.target.value = "";
    if (!rawFile) return;

    if (!rawFile.type.startsWith("image/")) {
      toast.error("Please select a valid image file (JPG, PNG, or WEBP).");
      return;
    }

    if (rawFile.size > 15 * 1024 * 1024) {
      toast.error("Photo is too large (max 15 MB).");
      return;
    }

    try {
      const processedFile = await compressImageFile(rawFile);
      const localPreview = URL.createObjectURL(processedFile);
      setPreviewUrl(localPreview);

      const formData = new FormData();
      formData.append("profilePhoto", processedFile);

      await dispatch(uploadProfilePhoto(formData)).unwrap();
      toast.success("Profile photo updated successfully!");
    } catch (err) {
      setPreviewUrl(null);
      const msg =
        typeof err === "string"
          ? err
          : err?.message || "Failed to upload profile photo. Please try again.";
      toast.error(msg);
    }
  };

  const displaySrc = previewUrl || profile?.profilePhoto || defaultAvatar;

  return (
    <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/80 p-6">
      <div className="relative group">
        <img
          src={displaySrc}
          alt={profile?.fullName || "Student"}
          onError={(e) => {
            e.currentTarget.src = defaultAvatar;
          }}
          className="h-36 w-36 rounded-full border-4 border-white object-cover shadow-md"
        />

        <button
          type="button"
          onClick={handleChooseFile}
          disabled={loadingPhotoUpload}
          title="Change Profile Photo"
          className="absolute bottom-1 right-1 flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white shadow-md transition hover:bg-blue-700 disabled:opacity-60"
        >
          {loadingPhotoUpload ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Camera size={18} />
          )}
        </button>
      </div>

      <h2 className="mt-4 text-xl font-bold text-slate-900">
        {profile?.fullName}
      </h2>

      {profile?.studentId && (
        <p className="mt-1 text-xs font-medium text-slate-500">
          Student ID: {profile.studentId}
        </p>
      )}

      <button
        type="button"
        onClick={handleChooseFile}
        disabled={loadingPhotoUpload}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
      >
        {loadingPhotoUpload ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            Uploading...
          </>
        ) : (
          <>
            <Camera size={16} />
            Upload New Photo
          </>
        )}
      </button>

      <p className="mt-2 text-center text-[11px] text-slate-400">
        JPG, PNG, or WEBP • Auto-optimized for fast upload
      </p>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}

export default ProfilePhotoUploader;
