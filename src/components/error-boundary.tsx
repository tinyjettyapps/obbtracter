import { Component, type ReactNode } from "react";
import { formatError } from "../lib/format";
import { InlineError } from "./status-text";

type Props = { children: ReactNode };
type State = { error: string | null };

export class ErrorBoundary extends Component<Props, State> {
	state: State = { error: null };

	static getDerivedStateFromError(error: unknown): State {
		return { error: formatError(error) };
	}

	render() {
		if (this.state.error) {
			return <InlineError>Preview crashed: {this.state.error}</InlineError>;
		}
		return this.props.children;
	}
}
