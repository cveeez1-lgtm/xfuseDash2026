-- Auto Add All Users to New Groups
-- كل المستخدمين يتم إضافتهم تلقائياً لأي مجموعة جديدة

-- Create function to add all users to a new group
CREATE OR REPLACE FUNCTION auto_add_all_users_to_group()
RETURNS TRIGGER AS $$
BEGIN
  -- Add all existing users to the new group
  INSERT INTO public.group_members (group_id, user_id, role)
  SELECT
    NEW.id,
    uid,
    CASE
      WHEN uid = NEW.created_by THEN 'admin'
      ELSE 'member'
    END
  FROM public.users
  ON CONFLICT (group_id, user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS trigger_auto_add_users_to_group ON public.group_conversations;

-- Create trigger on group creation
CREATE TRIGGER trigger_auto_add_users_to_group
  AFTER INSERT ON public.group_conversations
  FOR EACH ROW
  EXECUTE FUNCTION auto_add_all_users_to_group();

-- Also create a function to add new users to all existing groups
CREATE OR REPLACE FUNCTION auto_add_new_user_to_all_groups()
RETURNS TRIGGER AS $$
BEGIN
  -- Add the new user to all existing groups
  INSERT INTO public.group_members (group_id, user_id, role)
  SELECT
    id,
    NEW.uid,
    'member'
  FROM public.group_conversations
  ON CONFLICT (group_id, user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS trigger_auto_add_user_to_groups ON public.users;

-- Create trigger on user creation
CREATE TRIGGER trigger_auto_add_user_to_groups
  AFTER INSERT ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION auto_add_new_user_to_all_groups();

-- Manually add all existing users to all existing groups (one-time operation)
INSERT INTO public.group_members (group_id, user_id, role)
SELECT
  gc.id as group_id,
  u.uid as user_id,
  CASE
    WHEN u.uid = gc.created_by THEN 'admin'
    ELSE 'member'
  END as role
FROM public.group_conversations gc
CROSS JOIN public.users u
ON CONFLICT (group_id, user_id) DO NOTHING;
