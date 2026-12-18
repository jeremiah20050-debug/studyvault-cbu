import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import StudyVaultLoader from "../components/StudyVaultLoader";

function Materials() {
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;

    const openProgrammeCourses = async () => {
      try {
        // Get logged-in student
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) {
          navigate("/login", { replace: true });
          return;
        }

        // Get student's registered programme
        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("programme")
            .eq("id", user.id)
            .single();

        if (profileError) throw profileError;

        if (!profile?.programme) {
          throw new Error("Your registered programme was not found.");
        }

        // Find programme ID
        const { data: programme, error: programmeError } =
          await supabase
            .from("programmes")
            .select("id")
            .ilike("name", profile.programme.trim())
            .maybeSingle();

        if (programmeError) throw programmeError;

        if (!programme) {
          throw new Error("Your programme could not be found.");
        }

        if (mounted) {
          navigate(
            `/courses?programme=${programme.id}`,
            { replace: true }
          );
        }

      } catch (error) {
        console.error("OPEN PROGRAMME ERROR:", error);

        if (mounted) {
          navigate("/login", { replace: true });
        }
      }
    };

    openProgrammeCourses();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  return <StudyVaultLoader />;
}

export default Materials;