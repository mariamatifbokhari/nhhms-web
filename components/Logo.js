export default function Logo({ size = 64, text, zoom = 2.2 }) {
  const px = typeof size === "number" ? size : 64;
  return (
    <span className="flex items-center gap-3">
      <span
        className="block overflow-hidden rounded-full"
        style={{ width: px, height: px }}
      >
        <img
          src="/logo.png"
          alt="NHHMS logo"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: "scale(" + zoom + ")",
          }}
        />
      </span>
      {text && <span className="text-xl font-bold">{text}</span>}
    </span>
  );
}