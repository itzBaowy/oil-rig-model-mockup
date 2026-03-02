import type { MeshInfo } from "./OilRigViewer";

type MeshInfoPanelProps = {
  meshInfo: MeshInfo | null;
  onClose: () => void;
};

export function MeshInfoPanel({ meshInfo, onClose }: MeshInfoPanelProps) {
  if (!meshInfo) return null;

  return (
    <div style={{
      position: "absolute",
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      backgroundColor: "rgba(30, 41, 59, 0.95)",
      backdropFilter: "blur(10px)",
      color: "white",
      padding: "30px",
      borderRadius: "15px",
      boxShadow: "0 10px 40px rgba(0, 0, 0, 0.5)",
      minWidth: "400px",
      maxWidth: "500px",
      zIndex: 2000,
      border: "2px solid rgba(59, 130, 246, 0.3)"
    }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "20px",
        paddingBottom: "15px",
        borderBottom: "1px solid rgba(255, 255, 255, 0.1)"
      }}>
        <h2 style={{ 
          margin: 0, 
          fontSize: "24px",
          color: "#3b82f6"
        }}>
          🛠️ Component Details
        </h2>
        <button
          onClick={onClose}
          style={{
            background: "rgba(239, 68, 68, 0.2)",
            border: "none",
            color: "white",
            width: "32px",
            height: "32px",
            borderRadius: "50%",
            cursor: "pointer",
            fontSize: "18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "all 0.2s"
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(239, 68, 68, 0.4)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(239, 68, 68, 0.2)";
          }}
        >
          ✕
        </button>
      </div>

      <div style={{ lineHeight: "1.8" }}>
        {meshInfo.displayName && (
          <InfoRow label="Tên thiết bị" value={meshInfo.displayName} icon="🏷️" />
        )}
        <InfoRow label="Mesh ID" value={meshInfo.name} icon="🔖" />
        <InfoRow 
          label="Vị trí (X, Y, Z)" 
          value={`${meshInfo.position.x.toFixed(2)}, ${meshInfo.position.y.toFixed(2)}, ${meshInfo.position.z.toFixed(2)}`} 
          icon="📍"
        />
        <InfoRow 
          label="Kích thước (W×H×D)" 
          value={`${meshInfo.dimensions.x.toFixed(2)} × ${meshInfo.dimensions.y.toFixed(2)} × ${meshInfo.dimensions.z.toFixed(2)}`} 
          icon="📐"
        />
        <InfoRow 
          label="Số đỉnh (vertices)" 
          value={meshInfo.vertices.toLocaleString()} 
          icon="🔷"
        />
        <InfoRow 
          label="Số tam giác" 
          value={Math.floor(meshInfo.triangles).toLocaleString()} 
          icon="△"
        />
        <InfoRow 
          label="Loại vật liệu" 
          value={meshInfo.material} 
          icon="🎨"
        />
      </div>

      <div style={{
        marginTop: "20px",
        padding: "15px",
        backgroundColor: "rgba(59, 130, 246, 0.1)",
        borderRadius: "8px",
        fontSize: "12px",
        color: "#94a3b8"
      }}>
        💡 <strong>Tip:</strong> Click vào các phần khác của Oil Rig để xem thông tin chi tiết
      </div>
    </div>
  );
}

function InfoRow({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div style={{
      display: "flex",
      justifyContent: "space-between",
      padding: "12px 0",
      borderBottom: "1px solid rgba(255, 255, 255, 0.05)"
    }}>
      <span style={{ 
        color: "#94a3b8",
        fontSize: "14px"
      }}>
        {icon} {label}:
      </span>
      <span style={{ 
        fontWeight: "600",
        fontSize: "14px",
        color: "#e2e8f0"
      }}>
        {value}
      </span>
    </div>
  );
}
