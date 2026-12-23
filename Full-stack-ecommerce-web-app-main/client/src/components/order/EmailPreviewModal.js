import React from "react";
import { Modal } from "antd";
import { MailOutlined, CheckCircleOutlined } from "@ant-design/icons";

const EmailPreviewModal = ({ emailData, open, onClose }) => {
  if (!emailData) return null;

  return (
    <Modal
      open={open}
      visible={open}
      onCancel={onClose}
      footer={null}
      width={720}
      centered
      title={
        <span>
          <MailOutlined style={{ color: "var(--vsp-gold)", marginRight: 10 }} />
          Dispatched Order Confirmation Email
        </span>
      }
    >
      <div className="mb-3 p-3" style={{ borderRadius: 10, border: "1px solid var(--vsp-border)", background: "rgba(255,255,255,0.03)", fontSize: 13 }}>
        <div className="d-flex justify-content-between flex-wrap" style={{ gap: 8 }}>
          <span>
            <strong style={{ color: "var(--vsp-gold)" }}>To:</strong> {emailData.to}
          </span>
          <span style={{ color: "#44c496" }}>
            <CheckCircleOutlined />{" "}
            {emailData.deliveredLive ? "Delivered via Live SMTP" : "Dispatched & Archived"}
          </span>
        </div>
        <div className="mt-1">
          <strong style={{ color: "var(--vsp-gold)" }}>Subject:</strong> {emailData.subject}
        </div>
      </div>

      <div
        style={{
          maxHeight: "62vh",
          overflowY: "auto",
          borderRadius: 12,
          border: "1px solid var(--vsp-border)",
        }}
        dangerouslySetInnerHTML={{ __html: emailData.html }}
      />
    </Modal>
  );
};

export default EmailPreviewModal;
