import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getPurchasedCertificationIds, type PurchasedCertificationAccess } from "../lib/quizData";
import { useCheckoutSuccessPoll } from "./useCheckoutSuccessPoll";

/**
 * Whether the visitor has access to a certification: by the account-wide plan
 * set by an admin, or by a purchase still valid. This only decides which
 * screen to show - the paid questions themselves are withheld by the database.
 *
 * `known` waits on everything the answer reads (session, profile, purchases):
 * answering earlier flashed the locked card at someone who had paid.
 */
export function useCertificationAccess(certId: string | undefined) {
  const { ready: authReady, profileReady, user, profile, purchasesVersion } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [purchased, setPurchased] = useState<Map<string, PurchasedCertificationAccess>>(new Map());
  const [purchasesLoaded, setPurchasesLoaded] = useState(false);

  useEffect(() => {
    if (!user) {
      setPurchasesLoaded(true);
      return;
    }
    setPurchasesLoaded(false);
    getPurchasedCertificationIds(user.id)
      .then(setPurchased)
      // Resolved either way: a failed lookup must not hold the screen
      // forever, it just means no purchase-based access is known.
      .finally(() => setPurchasesLoaded(true));
  }, [user, purchasesVersion]);

  useCheckoutSuccessPoll(user, searchParams, setSearchParams, setPurchased);

  return {
    known: authReady && profileReady && purchasesLoaded,
    hasAccess: profile?.plan === "pro" || (certId ? purchased.has(certId) : false),
  };
}
