-- Defense in depth: child avatar strings are plain text, not markup.
-- The UI must still HTML-escape this value at every rendering sink.
ALTER TABLE public.children
  ADD CONSTRAINT children_avatar_safe
  CHECK (
    char_length(avatar) BETWEEN 1 AND 16
    AND avatar !~ '[<>]'
  );
