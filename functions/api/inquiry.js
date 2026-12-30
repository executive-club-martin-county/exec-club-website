import { serve } from '../_lib/inquiry.js';

export const onRequestPost = ({ request, env }) => serve(request, env);
