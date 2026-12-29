"use client";
import { Component, type ReactNode } from "react";

/** If a live figure throws, its still drawing takes over and the rest of the page keeps working (redesign spec §8.5). */
export class FigureBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
