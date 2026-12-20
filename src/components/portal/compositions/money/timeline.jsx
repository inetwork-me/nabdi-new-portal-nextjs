'use client'

// Kept for money/index.js: the vertical 24 px-dot timeline now lives in ops/activity-timeline.jsx (one component for
// case stages, dispute steps, ticket trail, booking/order activity, settlement activity and the supplier request path).
// Prop names: steps [{ key, title, desc, state: 'done' | 'current' | 'future' }]; TimelineCard adds title/description.
export { ActivityTimeline as Timeline, ActivityTimelineCard as TimelineCard } from '../ops/activity-timeline'
