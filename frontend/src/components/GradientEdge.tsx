import { BaseEdge, getBezierPath, type EdgeProps } from "@xyflow/react";

type EdgeData = { srcColor?: string; tgtColor?: string };

export default function GradientEdge(props: EdgeProps) {
  const {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    data,
    style,
    markerEnd,
  } = props;

  const { srcColor = "#4F8EF7", tgtColor = "#4F8EF7" } = (data ?? {}) as EdgeData;
  const gradId = `edge-grad-${id}`;

  const [path] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  return (
    <>
      <defs>
        <linearGradient
          id={gradId}
          gradientUnits="userSpaceOnUse"
          x1={sourceX}
          y1={sourceY}
          x2={targetX}
          y2={targetY}
        >
          <stop offset="0%" stopColor={srcColor} />
          <stop offset="100%" stopColor={tgtColor} />
        </linearGradient>
      </defs>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        style={{
          ...style,
          stroke: `url(#${gradId})`,
          strokeWidth: 2,
        }}
      />
    </>
  );
}
