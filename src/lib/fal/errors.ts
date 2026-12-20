import { AgentProtocolError, AgentRequestError } from "@fal-ai/client";
import { MissingFalKeyError } from "./client";

export interface FriendlyError {
  code: string;
  message: string;
  status: number;
}

function isCreditsErrorMessage(message: string): boolean {
  return /\b(out of credits?|insufficient credits?|not enough credits?|credit balance|credit limit|add credits|payment required)\b/i.test(
    message
  );
}

export function classifyFalError(error: unknown, fallbackMessage = "The creative agent encountered an unexpected error. Please try again."): FriendlyError {
  if (error instanceof MissingFalKeyError) {
    return {
      code: error.code,
      message: error.message,
      status: error.status,
    };
  }

  if (error instanceof AgentRequestError) {
    const httpStatus = error.status ?? 502;
    if (httpStatus === 402 || isCreditsErrorMessage(error.message)) {
      return {
        code: "INSUFFICIENT_CREDITS",
        message:
          "You're out of credits. Add credits at fal.ai/dashboard/billing, then try again.",
        status: httpStatus === 402 ? 402 : httpStatus,
      };
    }
    if (httpStatus === 401) {
      return {
        code: "INVALID_API_KEY",
        message:
          "Authentication with fal.ai failed. The FAL_KEY is invalid or revoked.",
        status: httpStatus,
      };
    }
    if (httpStatus === 403) {
      return {
        code: "PERMISSION_DENIED",
        message:
          "You're out of credits",
        status: httpStatus,
      };
    }
    if (httpStatus === 429) {
      return {
        code: "RATE_LIMITED",
        message: "Too many requests right now. Please wait a moment and try again.",
        status: 429,
      };
    }
    if (httpStatus === 404) {
      return {
        code: "NOT_FOUND",
        message: "The requested agent conversation or generation job could not be found.",
        status: 404,
      };
    }
    if (httpStatus === 408 || httpStatus === 504) {
      return {
        code: "TIMEOUT",
        message: "The request timed out while waiting for fal Agent. Try again or check generation status.",
        status: 504,
      };
    }
    return {
      code: "AGENT_REQUEST_ERROR",
      message: error.message && !error.message.includes("stack")
        ? error.message
        : fallbackMessage,
      status: httpStatus >= 400 && httpStatus < 600 ? httpStatus : 502,
    };
  }

  if (error instanceof AgentProtocolError) {
    return {
      code: "AGENT_PROTOCOL_ERROR",
      message: "Received an unexpected response format from the fal Agent service. Please retry.",
      status: 502,
    };
  }

  if (error instanceof Error) {
    const lower = error.message.toLowerCase();
    if (isCreditsErrorMessage(error.message)) {
      return {
        code: "INSUFFICIENT_CREDITS",
        message:
          "You're out of credits",
        status: 402,
      };
    }
    if (lower.includes("401") || lower.includes("unauthorized") || lower.includes("invalid api key")) {
      return {
        code: "INVALID_API_KEY",
        message: "Authentication failed. Please check your FAL_KEY environment variable.",
        status: 401,
      };
    }
    if (lower.includes("403") || lower.includes("forbidden") || lower.includes("permission")) {
      return {
        code: "PERMISSION_DENIED",
        message: "Your FAL_KEY lacks Agent permission. Create a key with the AGENT permission preset.",
        status: 403,
      };
    }
    if (lower.includes("timeout") || lower.includes("aborted") || lower.includes("timed out")) {
      return {
        code: "TIMEOUT",
        message: "The operation timed out. Video generations can take longer—please try again.",
        status: 504,
      };
    }
    if (lower.includes("fetch failed") || lower.includes("enotfound") || lower.includes("network")) {
      return {
        code: "NETWORK_ERROR",
        message: "Could not reach fal.ai. Please check your internet connection and try again.",
        status: 503,
      };
    }
    return {
      code: "AGENT_ERROR",
      message: fallbackMessage,
      status: 500,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: fallbackMessage,
    status: 500,
  };
}
