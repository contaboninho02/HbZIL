-- Require AAL2 (2FA-verified session) for admin-level access

DROP POLICY IF EXISTS "Admins can read sessions" ON public.site_sessions;
CREATE POLICY "Admins can read sessions"
ON public.site_sessions
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  AND (auth.jwt() ->> 'aal') = 'aal2'
);

DROP POLICY IF EXISTS "Users view own orders" ON public.orders;
CREATE POLICY "Users view own orders"
ON public.orders
FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR (public.has_role(auth.uid(), 'admin'::app_role) AND (auth.jwt() ->> 'aal') = 'aal2')
);

DROP POLICY IF EXISTS "Admins update orders" ON public.orders;
CREATE POLICY "Admins update orders"
ON public.orders
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role) AND (auth.jwt() ->> 'aal') = 'aal2')
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role) AND (auth.jwt() ->> 'aal') = 'aal2');