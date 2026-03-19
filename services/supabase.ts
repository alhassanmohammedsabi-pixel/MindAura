
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kjxgfefymhkxafbsixkd.supabase.co';
const supabaseAnonKey = 'sb_publishable_5b9w0WK1SYZLCpHyi9-N7Q_32ZDvTcI';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const logAdvisorSubmission = async (prompt: string, response: string, format: string) => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('advisor_submissions')
      .insert([
        { 
          user_id: user.id, 
          prompt, 
          response, 
          output_format: format 
        }
      ]);

    if (error) console.error('Error logging advisor submission:', error);
  } catch (e) {
    console.warn('Supabase logging skipped (Guest Mode or Connection Issue)');
  }
};

export const logLearningSubmission = async (trackId: string, trackTitle: string, message: string, response: string) => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('learning_submissions')
      .insert([
        { 
          user_id: user.id, 
          track_id: trackId, 
          track_title: trackTitle, 
          user_message: message, 
          tutor_response: response 
        }
      ]);

    if (error) console.error('Error logging learning submission:', error);
  } catch (e) {
    console.warn('Supabase logging skipped (Guest Mode or Connection Issue)');
  }
};
