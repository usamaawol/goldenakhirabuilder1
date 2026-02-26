import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, orderBy, serverTimestamp, Timestamp, getDoc } from "firebase/firestore";
import { db } from "./firebase";

export interface Post {
  id: string;
  author: string;
  authorId: string;
  content: string;
  timestamp: Timestamp;
  comments: Comment[];
}

export interface Comment {
  id: string;
  author: string;
  authorId: string;
  text: string;
  timestamp: any;
}

export async function createPost(authorId: string, author: string, content: string): Promise<void> {
  try {
    await addDoc(collection(db, "posts"), {
      author: author,
      authorId: authorId,
      content: content,
      timestamp: serverTimestamp(),
      comments: [],
    });
  } catch (error) {
    console.error("Error creating post:", error);
    throw error;
  }
}

export async function getPosts(): Promise<Post[]> {
  try {
    const q = query(collection(db, "posts"), orderBy("timestamp", "desc"));
    const snapshot = await getDocs(q);
    
    const posts = await Promise.all(
      snapshot.docs.map(async (postDoc) => {
        const postData = postDoc.data();
        
        // Fetch current user name from users collection
        let authorName = "User";
        try {
          const userDoc = await getDoc(doc(db, "users", postData.authorId));
          if (userDoc.exists()) {
            authorName = userDoc.data().name || "User";
          }
        } catch (error) {
          console.error("Error fetching user name:", error);
        }
        
        return {
          id: postDoc.id,
          author: authorName,
          authorId: postData.authorId,
          content: postData.content,
          timestamp: postData.timestamp,
          comments: postData.comments || [],
        } as Post;
      })
    );
    
    return posts;
  } catch (error) {
    console.error("Error getting posts:", error);
    return [];
  }
}

export async function updatePost(postId: string, content: string): Promise<void> {
  try {
    const postRef = doc(db, "posts", postId);
    await updateDoc(postRef, { content });
  } catch (error) {
    console.error("Error updating post:", error);
    throw error;
  }
}

export async function deletePost(postId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "posts", postId));
  } catch (error) {
    console.error("Error deleting post:", error);
    throw error;
  }
}

export async function addComment(postId: string, authorId: string, text: string): Promise<void> {
  try {
    const postRef = doc(db, "posts", postId);
    const postSnap = await getDoc(postRef);
    
    if (!postSnap.exists()) {
      throw new Error("Post not found");
    }
    
    // Fetch author name from users collection
    let authorName = "User";
    try {
      const userDoc = await getDoc(doc(db, "users", authorId));
      if (userDoc.exists()) {
        authorName = userDoc.data().name || "User";
      }
    } catch (error) {
      console.error("Error fetching user name:", error);
    }
    
    const postData = postSnap.data();
    const comments = postData.comments || [];
    
    const newComment = {
      id: `comment_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      author: authorName,
      authorId,
      text,
      timestamp: new Date().toISOString(),
    };
    
    comments.push(newComment);
    
    await updateDoc(postRef, { comments });
  } catch (error) {
    console.error("Error adding comment:", error);
    throw error;
  }
}

export async function deleteComment(postId: string, commentId: string): Promise<void> {
  try {
    const postRef = doc(db, "posts", postId);
    const postSnap = await getDoc(postRef);
    
    if (!postSnap.exists()) {
      throw new Error("Post not found");
    }
    
    const postData = postSnap.data();
    const comments = postData.comments || [];
    
    const updatedComments = comments.filter((c: Comment) => c.id !== commentId);
    
    await updateDoc(postRef, { comments: updatedComments });
  } catch (error) {
    console.error("Error deleting comment:", error);
    throw error;
  }
}
