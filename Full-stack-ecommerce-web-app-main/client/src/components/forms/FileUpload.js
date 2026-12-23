import React, { useState } from "react";
import Resizer from "react-image-file-resizer";
import axios from "axios";
import { useSelector } from "react-redux";
import { Avatar, Badge } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import { toast } from "react-toastify";
import { API_URL } from "../../functions/apiConfig";

const FileUpload = ({ values, setValues, setImageLoading }) => {
  const { user } = useSelector((state) => ({ ...state }));
  const [imageUrlInput, setImageUrlInput] = useState("");

  const fileUploadAndResize = (e) => {
    const files = e.target.files;
    if (!files || !files.length) return;

    setImageLoading(true);
    let currentFiles = [...(values.images || [])];

    Array.from(files).forEach((file) => {
      Resizer.imageFileResizer(
        file,
        900,
        900,
        "JPEG",
        92,
        0,
        (uri) => {
          axios
            .post(
              `${API_URL}/uploadimages`,
              { image: uri },
              { headers: { authtoken: user ? user.token : "" } }
            )
            .then((res) => {
              currentFiles = [...currentFiles, res.data];
              setValues((prev) => ({ ...prev, images: currentFiles }));
              setImageLoading(false);
            })
            .catch(() => {
              setImageLoading(false);
              toast.error("Image upload failed.", { theme: "dark" });
            });
        },
        "base64"
      );
    });
  };

  const handleAddUrl = () => {
    if (!imageUrlInput.trim()) return;
    const newImg = {
      public_id: `url_${Date.now()}`,
      url: imageUrlInput.trim(),
    };
    setValues((prev) => ({ ...prev, images: [...(prev.images || []), newImg] }));
    setImageUrlInput("");
  };

  const handleImageRemove = (public_id) => {
    setImageLoading(true);
    axios
      .post(
        `${API_URL}/removeimage`,
        { public_id },
        { headers: { authtoken: user ? user.token : "" } }
      )
      .then(() => {
        setImageLoading(false);
        setValues((prev) => ({
          ...prev,
          images: (prev.images || []).filter((item) => item.public_id !== public_id),
        }));
      })
      .catch(() => {
        setImageLoading(false);
        setValues((prev) => ({
          ...prev,
          images: (prev.images || []).filter((item) => item.public_id !== public_id),
        }));
      });
  };

  return (
    <div className="mb-3">
      <div className="d-flex flex-wrap mb-3" style={{ gap: 16 }}>
        {values.images &&
          values.images.map((image) => (
            <Badge
              style={{ cursor: "pointer", backgroundColor: "#e36576" }}
              count="×"
              key={image.public_id}
              onClick={() => handleImageRemove(image.public_id)}
            >
              <Avatar
                src={image.url}
                size={96}
                shape="square"
                style={{ borderRadius: 8, border: "1px solid rgba(217,188,140,0.3)" }}
              />
            </Badge>
          ))}
      </div>

      <div className="d-flex flex-wrap align-items-center" style={{ gap: 10 }}>
        <label className="vsp-btn-outline m-0" style={{ cursor: "pointer" }}>
          <UploadOutlined /> Upload Studio Photo
          <input type="file" multiple hidden accept="image/*" onChange={fileUploadAndResize} />
        </label>

        <div className="d-flex flex-grow-1" style={{ gap: 8, maxWidth: 420 }}>
          <input
            type="text"
            className="form-control vsp-input"
            placeholder="Or paste image URL (e.g. /images/brands/rolex-daytona.jpg)"
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
          />
          <button type="button" onClick={handleAddUrl} className="vsp-btn-outline">
            Add URL
          </button>
        </div>
      </div>
    </div>
  );
};

export default FileUpload;
