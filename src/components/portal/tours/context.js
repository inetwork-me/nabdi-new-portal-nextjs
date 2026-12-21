'use client'

// Guided tours · the runner's context (tour-host.jsx provides it). Kept in its own file so entry points
// (Dashboard first-visit Alert, Help card, «جولة سريعة»). Ported from charity-portal-web @ f97c7a8 can import the hook without pulling the runner in.
import * as React from 'react'

export const ToursContext = React.createContext(null)

/** The tours API ({ ready, available, active, start, resume, end, forPage, … }), or null outside TourProvider. */
export const useTours = () => React.useContext(ToursContext)
