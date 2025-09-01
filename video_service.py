import os
import time
import threading
import logging
import requests
from app import db
from models import Video

class VideoService:
    def __init__(self):
        self.runway_api_key = os.getenv('RUNWAY_API_KEY', 'your-runway-api-key')
        self.api_base_url = 'https://api.runwayml.com/v1'
        
    def generate_video_async(self, video_id):
        """Start video generation in a background thread"""
        thread = threading.Thread(target=self._generate_video, args=(video_id,))
        thread.daemon = True
        thread.start()
    
    def _generate_video(self, video_id):
        """Generate video using AI service"""
        from app import app
        with app.app_context():
            try:
                video = Video.query.get(video_id)
                if not video:
                    logging.error(f"Video {video_id} not found")
                    return
                
                # Update status to generating
                video.status = 'generating'
                video.progress = 0
                db.session.commit()
                
                # Simulate AI video generation process
                # In production, replace this with actual API calls to Runway ML or similar service
                total_steps = 10
                for step in range(total_steps + 1):
                    time.sleep(2)  # Simulate processing time
                    
                    progress = int((step / total_steps) * 100)
                    video.progress = progress
                    db.session.commit()
                    
                    if step == total_steps:
                        break
                
                # Create dummy video file (in production, this would be the actual generated video)
                os.makedirs('generated_videos', exist_ok=True)
                video_path = f'generated_videos/video_{video_id}.mp4'
                
                # Create a placeholder file (in production, save the actual generated video)
                with open(video_path, 'w') as f:
                    f.write(f"Video generated for prompt: {video.prompt}")
                
                # Update video record
                video.status = 'completed'
                video.progress = 100
                video.file_path = video_path
                video.completed_at = db.func.now()
                db.session.commit()
                
                logging.info(f"Video {video_id} generation completed successfully")
                
            except Exception as e:
                logging.error(f"Error generating video {video_id}: {e}")
                
                # Update video with error
                video = Video.query.get(video_id)
                if video:
                    video.status = 'failed'
                    video.error_message = str(e)
                    db.session.commit()
    
    def _call_runway_api(self, prompt, duration, fps, quality):
        """Call Runway ML API for video generation"""
        try:
            headers = {
                'Authorization': f'Bearer {self.runway_api_key}',
                'Content-Type': 'application/json'
            }
            
            data = {
                'text_prompt': prompt,
                'duration': duration,
                'fps': fps,
                'resolution': quality,
                'model': 'gen2'
            }
            
            response = requests.post(
                f'{self.api_base_url}/generate',
                headers=headers,
                json=data,
                timeout=30
            )
            
            if response.status_code == 200:
                return response.json()
            else:
                raise Exception(f"API call failed: {response.status_code} - {response.text}")
                
        except Exception as e:
            logging.error(f"Runway API error: {e}")
            raise e
