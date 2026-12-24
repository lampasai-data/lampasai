import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../i18n";
import CourseCatalogue from "./CourseCatalogue";
import TrainingRequestForm from "./TrainingRequestForm";

// "Formations" tab: the courses, then, for visitors only, the tailor-made
// training request.

export default function CoursesTab() {
  const { t } = useLanguage();
  const { user } = useAuth();
  return (
    <div className="pt-8">
      <CourseCatalogue />
      {!user && (
        <div className="mt-12">
          <TrainingRequestForm title={t.formations.requestTitle} lead={t.formations.requestLead} />
        </div>
      )}
    </div>
  );
}
